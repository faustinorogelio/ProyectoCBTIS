#Archivo que se encarga de todos los procesos de alumno


from conexiones.conexion import obtener_conexion
from flask import Blueprint, jsonify, request, send_file
from procesos.notis import *
from procesos.generarqr import *
from datetime import datetime
import io
from apscheduler.schedulers.background import BackgroundScheduler
from procesos.blueprint import *



# ============================================================
# CÓDIGO QR
# ============================================================

#Crea el QR para el alumno en alumno_dashboard.tsx
@api_bp.route('/api/get_qr/<no_control>/<aleatorio>')
def manejar_qr(no_control, aleatorio):
    try:
        conexion = obtener_conexion()
        with conexion.cursor() as cursor:
            cursor.execute("SELECT no_control FROM estudiante WHERE no_control = %s", (no_control,))
            id = cursor.fetchone()
            if id:
                return generar_qr(id[0], aleatorio)
            return jsonify({"Mensaje": "Error"})
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# LOGIN ALUMNO
# ============================================================

#Permite que el alumno inicie sesion

@api_bp.route('/api/login_alumno', methods=['POST'])
def login_alumno():
    # 1. Validación de entrada segura
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"status": "error", "mensaje": "JSON inválido o vacío"}), 400

    no_control = datos.get("id")
    password_ingresada = datos.get("password")
 
    conexion = obtener_conexion()
    if not conexion:
        return jsonify({"status": "error", "mensaje": "Error de conexión a BD"}), 500

    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                """
                SELECT 
                    e.estudiante_id, e.no_control, e.nombre, e.ap_paterno, e.ap_materno, 
                    g.grupo, g.aula, g.especialidad, 
                    e.contrasena, e.enLaEscuela
                FROM estudiante e
                INNER JOIN grupo g ON e.id_grupo = g.id_grupo
                WHERE e.no_control = %s
                """,
                (no_control,)
            )
            alumno = cursor.fetchone()
 
            if alumno:
                # alumno[8] es la contraseña en tu SELECT
                if str(alumno[8]) == str(password_ingresada):
                    
                    # Intentar enviar notificación sin bloquear el login
                    try:
                        cursor.execute("SELECT push_token FROM estudiante WHERE no_control = %s", (no_control,))
                        token_res = cursor.fetchone()
                        if token_res and token_res[0]:
                            enviar_notificacion_expo(
                                token_res[0], 
                                "¡Hola de nuevo!", 
                                f"{alumno[2]}, has iniciado sesión correctamente."
                            )
                    except Exception as notify_err:
                        print(f"Error ignores de notificación: {notify_err}")

                    return jsonify({
                        "id": alumno[0],
                        "no_control": alumno[1],
                        "nombre": alumno[2],
                        "ap_paterno": alumno[3],
                        "ap_materno": alumno[4],
                        "grupo": alumno[5],
                        "aula": alumno[6],
                        "especialidad": alumno[7],
                        "enLaEscuela": alumno[9]
                    }), 200
                else:
                    return jsonify({"status": "error", "mensaje": "Contraseña incorrecta"}), 401
            else:
                return jsonify({"status": "error", "mensaje": "Número de control no registrado"}), 404
    except Exception as e:
        print(f"Error real en Python: {e}") # Esto saldrá en los logs de Railway
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# ============================================================
# PASO 1: VALIDAR CÓDIGO QR E IR A PANTALLA DE 2FA
# ============================================================
@api_bp.route('/api/validar_qr/<no_control>/<aleatorio>', methods=['GET'])
def validar_qr_asistencia(no_control, aleatorio):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Buscar al alumno, su grupo Y SU CÓDIGO QR ACTIVO EN LA BASE DE DATOS
            # (Asumiendo que tienes una columna 'qr_actual' o similar en tu tabla)
            cursor.execute(
                """
                SELECT estudiante_id, nombre, id_grupo, qr_actual 
                FROM estudiante WHERE no_control = %s
                """,
                (no_control,)
            )
            alumno = cursor.fetchone()

            if alumno is None:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            estudiante_db_id = alumno[0]
            nombre_alumno    = alumno[1]
            id_grupo         = alumno[2]
            qr_db_actual     = alumno[3] # El token aleatorio guardado en la BD
            ahora            = datetime.now()

            # ─── NUEVA VALIDACIÓN CRÍTICA ──────────────────────────────────
            # Comparamos el "aleatorio" de la URL con el que la app del alumno registró en BD
            if qr_db_actual != aleatorio:
                return jsonify({
                    "status": "error", 
                    "mensaje": "Código QR expirado o inválido. Genere uno nuevo."
                }), 410  # 410 Gone (Expirado)
            # ───────────────────────────────────────────────────────────────

            # 2. Buscar qué clase le toca AHORA (Tu lógica actual se queda igual...)
            cursor.execute(
                "SELECT clase_id, Horario FROM clases WHERE id_grupo = %s",
                (id_grupo,)
            )
            clases_grupo = cursor.fetchall()
            clase_activa_id = None

            for clase in clases_grupo:
                clase_id = clase[0]
                horario  = clase[1] 

                if not horario:
                    continue

                horario_str = str(horario).strip().strip('"')
                partes = horario_str.replace('–', '-').split('-')
                if len(partes) < 1:
                    continue

                try:
                    hora_inicio = datetime.strptime(partes[0].strip(), '%H:%M').replace(
                        year=ahora.year, month=ahora.month, day=ahora.day
                    )
                    hora_fin = datetime.strptime(partes[1].strip(), '%H:%M').replace(
                        year=ahora.year, month=ahora.month, day=ahora.day
                    ) if len(partes) > 1 else None
                except ValueError:
                    continue

                if hora_inicio <= ahora and (hora_fin is None or ahora <= hora_fin):
                    clase_activa_id = clase_id
                    break

            if clase_activa_id is None:
                return jsonify({"status": "error", "mensaje": "No tienes ninguna clase activa en este horario"}), 400

            # 3. Verificar si ya registró asistencia hoy
            cursor.execute(
                """
                SELECT asistencia_id FROM asistencia_clase 
                WHERE estudiante_id = %s AND clase_id = %s AND DATE(fecha) = %s
                """,
                (estudiante_db_id, clase_activa_id, ahora.date())
            )
            ya_existe = cursor.fetchone()

            if ya_existe:
                return jsonify({
                    "status": "ya_registrado",
                    "mensaje": "Ya tienes asistencia registrada para esta clase hoy."
                }), 200

            return jsonify({
                "status": "autorizado",
                "mensaje": "QR Válido. Proceda a ingresar el código del profesor.",
                "datos_clase": {
                    "estudiante_id": estudiante_db_id,
                    "clase_id": clase_activa_id,
                    "nombre_alumno": nombre_alumno
                }
            }), 200

    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# ============================================================
# PASO 2: VERIFICAR CÓDIGO 2FA Y REGISTRAR ASISTENCIA FINAL
# ============================================================
@api_bp.route('/api/verificar_codigo_2fa', methods=['POST'])
def verificar_codigo_2fa():
    datos = request.json
    estudiante_id = datos.get('estudiante_id')
    clase_id = datos.get('clase_id')
    codigo_ingresado = datos.get('codigo_ingresado')

    if not all([estudiante_id, clase_id, codigo_ingresado]):
        return jsonify({"status": "error", "mensaje": "Faltan datos obligatorios"}), 400

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Obtener el código real de la clase y su horario de inicio
            cursor.execute(
                "SELECT codigo_2fa, Horario FROM clases WHERE clase_id = %s",
                (clase_id,)
            )
            clase_info = cursor.fetchone()

            if not clase_info:
                return jsonify({"status": "error", "mensaje": "Clase no encontrada"}), 404

            codigo_db = clase_info[0]
            horario_str = str(clase_info[1]).replace('–', '-').split('-')[0].strip()
            
            ahora = datetime.now()
            hora_inicio = datetime.strptime(horario_str, '%H:%M').replace(
                year=ahora.year, month=ahora.month, day=ahora.day
            )

            # 2. Validar si el código coincide
            if codigo_db is None or codigo_ingresado != codigo_db:
                return jsonify({"status": "error", "mensaje": "Código de acceso incorrecto o expirado"}), 401

            # 3. Calcular si es Presente (1) o Tardanza (2) basado en tus 6 minutos de regla
            minutos_tardanza = 6
            diferencia_minutos = (ahora - hora_inicio).total_seconds() / 60
            estado = 1 if diferencia_minutos <= minutos_tardanza else 2

            # 4. Insertar el registro oficial de asistencia
            cursor.execute(
                "INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente) VALUES (%s, %s, %s, %s)",
                (estudiante_id, clase_id, ahora, estado)
            )

            # 5. Guardar en historial de notificaciones
            estado_texto = 'Presente' if estado == 1 else 'Tardanza'
            titulo_notif = "Registro de Clase (2FA)"
            cuerpo_clase = f"Asistencia registrada como {estado_texto} a las {ahora.strftime('%I:%M %p')}."
            
            cursor.execute(
                "INSERT INTO notificaciones (estudiante_id, titulo, cuerpo, fecha) VALUES (%s, %s, %s, %s)",
                (estudiante_id, titulo_notif, cuerpo_clase, ahora)
            )
            
            conexion.commit()

            return jsonify({
                "status": "success",
                "estado": estado_texto,
                "mensaje": f"Asistencia registrada exitosamente como: {estado_texto}"
            }), 200

    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# ============================================================
# HISTORIAL DE ENTRADAS (huella)
# ============================================================
@api_bp.route('/api/historial/<no_control>', methods=['GET'])
def obtener_historial(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql_query = """
                SELECT 
                    h.entrada_id, 
                    h.hora_entrada, 
                    h.hora_salida
                FROM entrada_huella h
                INNER JOIN estudiante e ON h.estudiante_id = e.estudiante_id
                WHERE e.no_control = %s 
                ORDER BY h.hora_entrada DESC
                LIMIT 10
            """
            cursor.execute(sql_query, (no_control,))
            registros = cursor.fetchall()
 
            historial = []
            for reg in registros:
                fecha_str   = reg[1].strftime('%d/%m/%Y') if reg[1] else "--/--/--"
                entrada_str = reg[1].strftime('%H:%M')    if reg[1] else "--:--"
                salida_str  = reg[2].strftime('%H:%M')    if reg[2] else "--:--"
                historial.append({
                    "id":      reg[0],
                    "fecha":   fecha_str,
                    "entrada": entrada_str,
                    "salida":  salida_str
                })
 
            return jsonify(historial), 200
    except Exception as e:
        print(f"Error detectado: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
 


# ============================================================
# FOTO DE PERFIL — OBTENER
# ============================================================
@api_bp.route('/api/get_foto/<no_control>', methods=['GET'])
def get_foto(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "SELECT foto FROM estudiante WHERE no_control = %s",
                (no_control,)
            )
            row = cursor.fetchone()
 
            if not row or row[0] is None:
                return jsonify({"status": "error", "mensaje": "Este alumno no tiene foto"}), 404
 
            return send_file(
                io.BytesIO(row[0]),
                mimetype='image/jpeg',
                as_attachment=False
            )
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()



# ============================================================
# HORARIO ALUMNO
# ============================================================
# Devuelve las clases del grupo al que pertenece el alumno.
# Se obtiene el id_grupo desde la tabla estudiante usando
# no_control, y luego se consultan todas las clases de ese
# grupo junto con el nombre del maestro desde maestros.
#
# Respuesta JSON:
# [
#   {
#     "clase_id":    1,
#     "dia":         "Lunes",
#     "hora_inicio": "07:00",
#     "hora_fin":    "08:00",
#     "materia":     "Matemáticas",
#     "maestro":     "García López Juan",
#     "aula":        "A-101"
#   },
#   ...
# ]
# ============================================================
@api_bp.route('/api/horario/<no_control>', methods=['GET'])
def obtener_horario(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:

            # 1. Obtener el id_grupo del alumno
            cursor.execute(
                "SELECT id_grupo FROM estudiante WHERE no_control = %s",
                (no_control,)
            )
            fila = cursor.fetchone()

            if not fila:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            id_grupo = fila[0]

            # 2. Consultar todas las clases de ese grupo
            sql = """
            SELECT
                cl.clase_id,
                cl.materia,
                JSON_UNQUOTE(cl.Horario),
                JSON_UNQUOTE(cl.Dias),
                COALESCE(g.grupo, 'Sin grupo') AS grupo
            FROM clases cl
            LEFT JOIN grupo g ON cl.id_grupo = g.id_grupo
            WHERE cl.id_grupo = %s
            ORDER BY cl.clase_id ASC
            """
            cursor.execute(sql, (id_grupo,))
            filas = cursor.fetchall()

            horario = []
            for r in filas:
                horario.append({
                    "clase_id": r[0],
                    "materia":  r[1] or "Sin materia",
                    "horario":  str(r[2]) if r[2] else "--",
                    "dias":     str(r[3]) if r[3] else "--",
                    "grupo":    r[4]
                })

            return jsonify(horario), 200

    except Exception as e:
        print(f"Error en /api/horario: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


#Registra la asistencia cuando el alumno ingresa su huella
#==================================================================================
#=== Registro huella
#==================================================================================

@api_bp.route('/api/asistencia/huella_directa', methods=['GET','POST'])
def registrar_asistencia_huella():
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"status": "error", "mensaje": "Datos no recibidos"}), 400

    id_alumno_sensor = datos.get("huella_id") 

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Identificar al alumno
            # VERIFICACIÓN: Asegúrate que la columna se llame 'estudiante_id' y no 'id' o 'no_control'
            # Agregamos push_token para la notificación
            cursor.execute("SELECT estudiante_id, nombre, push_token FROM estudiante WHERE estudiante_id = %s", (id_alumno_sensor,))
            alumno = cursor.fetchone()

            if not alumno:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            est_id, nombre, token_alumno = alumno
            ahora = datetime.now()
            # Formato de hora para el mensaje
            hora_msg = ahora.strftime('%I:%M %p')

            # 2. Buscar si este alumno tiene una entrada abierta en 'entrada_huella'
            # VERIFICACIÓN: Que la tabla sea 'entrada_huella' y la columna 'hora_salida'
            sql_buscar_abierta = """
                SELECT entrada_id FROM entrada_huella 
                WHERE estudiante_id = %s AND hora_salida IS NULL 
                ORDER BY hora_entrada DESC LIMIT 1
            """
            cursor.execute(sql_buscar_abierta, (est_id,))
            registro_abierto = cursor.fetchone()

            if registro_abierto:
                # --- LÓGICA DE SALIDA ---
                id_registro = registro_abierto[0]
                
                sql_update_asistencia = "UPDATE entrada_huella SET hora_salida = %s WHERE entrada_id = %s"
                cursor.execute(sql_update_asistencia, (ahora, id_registro))
                
                # VERIFICACIÓN: El campo 'enLaEscuela' debe existir en tu tabla 'estudiante'
                sql_update_estado = "UPDATE estudiante SET enLaEscuela = 0 WHERE estudiante_id = %s"
                cursor.execute(sql_update_estado, (est_id,))
                
                texto_tipo = "Salida"
                cuerpo_notif = f"{nombre} ha registrado su SALIDA a las {hora_msg}."
            else:
                # --- LÓGICA DE ENTRADA ---
                # VERIFICACIÓN: Que las columnas sean 'estudiante_id' y 'hora_entrada'
                sql_insert_asistencia = "INSERT INTO entrada_huella (estudiante_id, hora_entrada) VALUES (%s, %s)"
                cursor.execute(sql_insert_asistencia, (est_id, ahora))
                
                sql_update_estado = "UPDATE estudiante SET enLaEscuela = 1 WHERE estudiante_id = %s"
                cursor.execute(sql_update_estado, (est_id,))
                
                texto_tipo = "Entrada"
                cuerpo_notif = f"{nombre} ha registrado su ENTRADA a las {hora_msg}."

            # --- ENVÍO DE NOTIFICACIÓN ---
            if token_alumno:
                # Usamos la función enviar_push que definimos antes
                enviar_push(token_alumno, f"Aviso de {texto_tipo}", cuerpo_notif)
                cursor.execute(
                    "INSERT INTO notificaciones (estudiante_id, titulo, cuerpo, fecha) VALUES (%s, %s, %s, %s)",
                    (est_id, f"Aviso de {texto_tipo}", cuerpo_notif, ahora)
                )

            conexion.commit()
            return jsonify({
                "status": "ok",
                "mensaje": f"{texto_tipo} para {nombre}",
                "estudiante_id": est_id,
                "hora": ahora.strftime('%H:%M:%S'),
                "enLaEscuela": 1 if not registro_abierto else 0
            }), 200

    except Exception as e:
        if conexion: conexion.rollback()
        print(f"Error en huella_directa: {e}") # Log para debug en Railway
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        if conexion: conexion.close()


#Para cambiar la contraseña, en configuracion
#==================================================================================
#=== CAMBIO DE CONTRASEÑA 
#==================================================================================

@api_bp.route('/api/alumno/cambiar_contrasena', methods=['PUT'])
def cambiar_contrasena_alumno():
    datos = request.json
    no_control        = datos.get('no_control')
    nueva_contrasena  = datos.get('nueva_contrasena')
    confirmar         = datos.get('confirmar_contrasena')

    if not no_control or not nueva_contrasena or not confirmar:
        return jsonify({"status": "error", "mensaje": "Faltan campos"}), 400
    if nueva_contrasena != confirmar:
        return jsonify({"status": "error", "mensaje": "Las contraseñas no coinciden"}), 400
    if len(nueva_contrasena) < 5:
        return jsonify({"status": "error", "mensaje": "Mínimo 5 dígitos"}), 400
    if not nueva_contrasena.isdigit():
        return jsonify({"status": "error", "mensaje": "Solo se permiten números"}), 400

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "UPDATE estudiante SET contrasena = %s WHERE no_control = %s",
                (nueva_contrasena, no_control)
            )
            if cursor.rowcount == 0:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Contraseña actualizada"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

#Registra si el alumno esta en la escuela, eso activa un circulo de actividad en dashboard_alumno.tsx
#==================================================================================
#=== enLaEscuela
#==================================================================================
@api_bp.route('/api/alumno/estado/<no_control>', methods=['GET'])
def obtener_estado_escuela(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Solo pedimos el campo necesario
            cursor.execute("SELECT enLaEscuela FROM estudiante WHERE no_control = %s", (no_control,))
            resultado = cursor.fetchone()
            
            if resultado is not None:
                # Retornamos un JSON súper simple
                return jsonify({"enLaEscuela": resultado[0]}), 200
            else:
                return jsonify({"enLaEscuela": 0, "error": "No encontrado"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conexion.close()

#Registra alumnos ausentes en registrosAsistencia.tsx
# ============================================================
# JOB — REGISTRAR AUSENTES AUTOMÁTICAMENTE
# ============================================================
def registrar_ausentes_automatico():
    ahora = datetime.now()
    hoy   = ahora.date()
    hora_actual = ahora.strftime('%H:%M')

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Buscar clases cuyo horario ya terminó hoy
            cursor.execute("SELECT clase_id, id_grupo, Horario FROM clases WHERE Horario IS NOT NULL")
            clases = cursor.fetchall()

            for clase in clases:
                clase_id, id_grupo, horario = clase
                if not horario:
                    continue
                try:
                    partes = horario.replace('"', '').replace('–', '-').split('-')
                    if len(partes) < 2:
                        continue
                    hora_fin = partes[1].strip()
                    # Solo procesar si la clase ya terminó
                    if hora_actual < hora_fin:
                        continue
                except Exception:
                    continue

                # Obtener alumnos del grupo
                cursor.execute(
                    "SELECT estudiante_id FROM estudiante WHERE id_grupo = %s",
                    (id_grupo,)
                )
                alumnos = cursor.fetchall()

                for (estudiante_id,) in alumnos:
                    # Verificar si ya tiene registro hoy para esta clase
                    cursor.execute(
                        """
                        SELECT asistencia_id FROM asistencia_clase
                        WHERE estudiante_id = %s AND clase_id = %s AND DATE(fecha) = %s
                        """,
                        (estudiante_id, clase_id, hoy)
                    )
                    existe = cursor.fetchone()
                    if not existe:
                        # Insertar ausente automático
                        cursor.execute(
                            """
                            INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente)
                            VALUES (%s, %s, %s, 0)
                            """,
                            (estudiante_id, clase_id, ahora)
                        )

            conexion.commit()
    except Exception as e:
        print(f"Error en job ausentes: {e}")
    finally:
        conexion.close()


#Para que aparezca tabla de asistencia para el alumno en registroAsistencia.tsx
# ============================================================
# REGISTROS DE ASISTENCIA — OBTENER (alumno)
# Devuelve el historial de asistencia del alumno con estado:
# 0=Ausente | 1=Presente | 2=Tardanza
# ============================================================
@api_bp.route('/api/registros/<no_control>', methods=['GET'])
def obtener_registros_asistencia(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:

            # Verificar que el alumno existe
            cursor.execute(
                "SELECT estudiante_id FROM estudiante WHERE no_control = %s",
                (no_control,)
            )
            fila = cursor.fetchone()
            if not fila:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            estudiante_id = fila[0]

            # Traer todos sus registros con el nombre de la materia y total_horas
            sql = """
                SELECT 
                    ac.fecha,
                    ac.presente,
                    cl.materia,
                    COALESCE(cl.total_horas, 0) AS total_horas
                FROM asistencia_clase ac
                JOIN clases cl ON ac.clase_id = cl.clase_id
                WHERE ac.estudiante_id = %s
                ORDER BY ac.fecha DESC
            """
            cursor.execute(sql, (estudiante_id,))
            filas = cursor.fetchall()

            ESTADOS = {0: 'Ausente', 1: 'Presente', 2: 'Tardanza'}

            registros = []
            for r in filas:
                fecha_dt    = r[0]
                presente    = r[1]
                materia     = r[2] or 'Sin materia'
                total_horas = int(r[3]) if r[3] else 0

                registros.append({
                    "fecha":       fecha_dt.strftime('%d %b %Y') if fecha_dt else '--',
                    "hora":        fecha_dt.strftime('%H:%M')    if fecha_dt else '--:--',
                    "estado":      ESTADOS.get(presente, 'Ausente'),
                    "materia":     materia,
                    "total_horas": total_horas
                })

            return jsonify(registros), 200

    except Exception as e:
        print(f"Error en /api/registros: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
# ============================================================
# BOLETA DE CALIFICACIONES — OBTENER (alumno)
# ============================================================
@api_bp.route('/api/boleta/<no_control>', methods=['GET'])
def obtener_boleta(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Traemos la materia y los 3 parciales enlazando las tablas correspondientes
            sql = """
                SELECT 
                    cl.materia,
                    c.primer_parcial,
                    c.segundo_parcial,
                    c.tercer_parcial
                FROM calificaciones c
                JOIN estudiante e ON c.estudiante_id = e.estudiante_id
                JOIN clases cl ON cl.clase_id = c.clase_id
                WHERE e.no_control = %s
                ORDER BY cl.materia ASC
            """
            cursor.execute(sql, (no_control,))
            filas = cursor.fetchall()
            boleta = []
            for r in filas:
                # Validamos si la calificación existe, si no, dejamos un guion '-' 
                # para que no aparezca un 0.0 injustificado en la app.
                p1 = r[1] if r[1] is not None else "-"
                p2 = r[2] if r[2] is not None else "-"
                p3 = r[3] if r[3] is not None else "-"
                valores_validos = [float(p) for p in [p1, p2, p3] if isinstance(p, (int, float)) or str(p).replace('.','',1).isdigit()]
                
                if valores_validos:
                    promedio = round(sum(valores_validos) / len(valores_validos), 1)
                else:
                    promedio = "-"
                boleta.append({
                    "materia":  r[0] or "Sin materia",
                    "p1":       p1,
                    "p2":       p2,
                    "p3":       p3,
                    "promedio": promedio
                })
            return jsonify(boleta), 200
    except Exception as e:
        print(f"Error en /api/boleta: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


@api_bp.route('/api/notificaciones/<no_control>', methods=['GET', 'POST'])
def gestionar_notificaciones_alumno(no_control):
    conexion = obtener_conexion()
    if not conexion:
        return jsonify({"status": "error", "mensaje": "Error de conexión a la base de datos"}), 500

    try:
        with conexion.cursor() as cursor:
            # 1. Buscar al alumno por su número de control para obtener el estudiante_id real
            cursor.execute(
                "SELECT estudiante_id FROM estudiante WHERE no_control = %s", 
                (no_control,)
            )
            alumno = cursor.fetchone()
            print(f"DEBUG NOTIFICACIONES -> No. Control recibido: {no_control} | Alumno encontrado en BD: {alumno}")
            
            if not alumno:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado con ese número de control"}), 404

            estudiante_id = alumno[0] # Esta es la llave foránea que usaremos abajo

            # 2. Si el método es POST, marcamos las notificaciones de este ID como leídas
            if request.method == 'POST':
                cursor.execute(
                    "UPDATE notificaciones SET leido = 1 WHERE estudiante_id = %s AND leido = 0",
                    (estudiante_id,)
                )
                conexion.commit()
                return jsonify({"status": "ok", "mensaje": "Notificaciones marcadas como leídas"}), 200

            # 3. Si el método es GET, recuperamos el historial usando el estudiante_id hallado
            sql = """
                SELECT 
                    notificacion_id,
                    titulo,
                    cuerpo,
                    fecha,
                    leido
                FROM notificaciones
                WHERE estudiante_id = %s
                ORDER BY fecha DESC
                LIMIT 50
            """
            cursor.execute(sql, (estudiante_id,))
            filas = cursor.fetchall()

            historial = []
            for r in filas:
                historial.append({
                    "notificacion_id": r[0],
                    "titulo": r[1],
                    "cuerpo": r[2],
                    "fecha": r[3].strftime('%d/%m/%Y %H:%M:%S') if r[3] else None,
                    "leido": bool(r[4])
                })

            return jsonify(historial), 200

    except Exception as e:
        if conexion: conexion.rollback()
        print(f"Error en gestionar_notificaciones_alumno: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# SCHEDULER — inicia con gunicorn y con python directo
# ============================================================
_scheduler = BackgroundScheduler()
_scheduler.add_job(registrar_ausentes_automatico, 'interval', minutes=1)
_scheduler.start()