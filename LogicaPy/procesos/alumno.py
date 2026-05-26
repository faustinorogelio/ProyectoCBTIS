#Archivo que se encarga de todos los procesos de alumno


from conexiones.conexion import obtener_conexion
from flask import Blueprint, jsonify, request, send_file
from procesos.notis import *
from procesos.generarqr import *
from datetime import datetime
import io
from apscheduler.schedulers.background import BackgroundScheduler
from procesos.blueprint import *
from procesos.horario import obtener_clase_activa_por_horario
import traceback
from zoneinfo import ZoneInfo

DIAS_MAP = {
    0: 'Lun', 1: 'Mar', 2: 'Mié', 3: 'Jue', 4: 'Vie', 5: 'Sáb', 6: 'Dom'
}

# ============================================================
# CÓDIGO QR
# ============================================================

#Crea el QR para el alumno en alumno_dashboard.tsx
@api_bp.route('/api/get_qr/<no_control>')
def manejar_qr(no_control):
    try:
        conexion = obtener_conexion()
        with conexion.cursor() as cursor:
            cursor.execute("SELECT no_control FROM estudiante WHERE no_control = %s", (no_control,))
            id = cursor.fetchone()
            if id:
                return generar_qr(id[0])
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
                if str(alumno[8]) == str(password_ingresada):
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
        print(f"Error real en Python: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


@api_bp.route('/api/alumno/verificar_clase_activa/<no_control>', methods=['GET'])
def verificar_clase_activa(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Obtener el grupo del alumno
            cursor.execute("SELECT id_grupo FROM estudiante WHERE no_control = %s", (no_control,))
            fila_estudiante = cursor.fetchone()
            
            if not fila_estudiante:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404
                
            id_grupo = fila_estudiante[0]

            # 2. Traer las sesiones con el nuevo formato relacional (Clase_ID, Dia, Horario)
            cursor.execute("""
                SELECT cl.clase_id, cs.dia AS Dias, 
                       CONCAT(SUBSTRING(cs.hora_inicio, 1, 5), '-', SUBSTRING(cs.hora_fin, 1, 5)) AS Horario
                FROM clases cl
                INNER JOIN clase_sesion cs ON cl.clase_id = cs.clase_id
                WHERE cl.id_grupo = %s
            """, (id_grupo,))
            clases_grupo = cursor.fetchall()

            # Si el grupo no tiene materias asignadas en la BD
            if not clases_grupo:
                return jsonify({"status": "error", "mensaje": "El grupo no tiene clases programadas"}), 400

            # 3. Llamar al validador de horario que ajustamos con la hora de México
            clase_id_activa = obtener_clase_activa_por_horario(clases_grupo)

            # ¡Aquí está el detalle! Si no hay clase activa, devolvemos un mensaje claro
            if not clase_id_activa:
                return jsonify({
                    "status": "error", 
                    "mensaje": "No tienes ninguna clase activa en este momento administrativo."
                }), 400

            # 4. Si pasa, buscas si el maestro ya inició la sesión (tu lógica normal)
            # ... (De aquí para abajo dejas tu código tal como lo tenías)
            return jsonify({"status": "success", "clase_id": clase_id_activa}), 200

    except Exception as e:
        print(f"Error en verificar_clase_activa: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


@api_bp.route('/api/verificar_codigo_2fa', methods=['POST'])
def verificar_codigo_2fa():
    conexion = obtener_conexion()
    cursor = None
    try:
        datos = request.get_json() or {}
        
        clase_id_raw = datos.get('clase_id')
        alumno_raw = datos.get('estudiante_id') or datos.get('no_control') or datos.get('numControl')
        
        # .strip() elimina espacios accidentales; aseguramos pasar a string limpio
        codigo_ingresado = str(datos.get('codigo', '')).strip()

        def limpiar_numero(valor):
    # Agregamos 'nan' a la lista negra de strings inválidos
            if valor is None or str(valor).lower() in ['nan', 'undefined', 'null', '', 'none']:
                return None
            try:
                # Se remueven espacios y se forza la conversión a entero de forma segura
                return int(float(str(valor).strip()))
            except:
                return str(valor).strip()

        clase_id = limpiar_numero(clase_id_raw)
        identificador_alumno = limpiar_numero(alumno_raw)

        print(f"[DEBUG ASISTENCIA] Entrada -> Alumno: {identificador_alumno} (Tipo: {type(identificador_alumno)}), Clase: {clase_id}, Código: '{codigo_ingresado}'")

        if clase_id is None or identificador_alumno is None or not codigo_ingresado:
            return jsonify({
                "status": "error", 
                "mensaje": "Parámetros requeridos inválidos o incompletos."
            }), 400

        cursor = conexion.cursor(dictionary=True, buffered=True)

        # 1. TRADUCIR EL IDENTIFICADOR USANDO LAS COLUMNAS REALES
        # Convertimos a string el parámetro para mitigar fallas si la columna no_control es VARCHAR
        cursor.execute("""
            SELECT estudiante_id FROM estudiante 
            WHERE estudiante_id = %s OR no_control = %s
            LIMIT 1
        """, (str(identificador_alumno), str(identificador_alumno)))
        alumno_encontrado = cursor.fetchone()

        if not alumno_encontrado:
            return jsonify({"status": "error", "mensaje": "El alumno no está registrado en el sistema."}), 404

        estudiante_id_real = alumno_encontrado['estudiante_id']

        # 2. BUSCAR EL CÓDIGO DE LA CLASE
        cursor.execute("SELECT codigo_2fa FROM clases WHERE clase_id = %s", (clase_id,))
        clase = cursor.fetchone()

        if not clase:
            return jsonify({"status": "error", "mensaje": "La clase especificada no existe."}), 404

        # Forzamos conversión a string del código guardado en la BD y quitamos espacios
        codigo_bd = str(clase['codigo_2fa']).strip()

        print(f"[DEBUG ASISTENCIA] Comparando Código BD: '{codigo_bd}' con Código Ingresado: '{codigo_ingresado}'")

        if codigo_bd != codigo_ingresado:
            return jsonify({"status": "error", "mensaje": "El código de asistencia es incorrecto."}), 400

        # 3. VERIFICAR DUPLICADO
        hoy = datetime.now().date()
        cursor.execute("""
            SELECT asistencia_id FROM asistencia_clase
            WHERE estudiante_id = %s AND clase_id = %s AND DATE(fecha) = %s
        """, (estudiante_id_real, clase_id, hoy))
        ya_existe = cursor.fetchone()

        if ya_existe:
            return jsonify({
                "status":  "success",
                "mensaje": "Tu asistencia ya fue registrada anteriormente para esta clase."
            }), 200

        # 4. REGISTRO DE ASISTENCIA
        ahora = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        cursor.execute("""
            INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente)
            VALUES (%s, %s, %s, 1)
        """, (estudiante_id_real, clase_id, ahora))
        
        conexion.commit()
        print(f"[DEBUG ASISTENCIA] ¡Asistencia exitosa para Estudiante ID: {estudiante_id_real}!")

        return jsonify({
            "status":  "success",
            "mensaje": "¡Asistencia registrada con éxito!"
        }), 200

    except Exception as e:
        print("====== ERROR CRÍTICO EN VERIFICAR_CODIGO_2FA ======")
        import traceback
        traceback.print_exc()
        return jsonify({"status": "error", "mensaje": f"Error interno: {str(e)}"}), 500
    finally:
        if cursor: cursor.close()
        if conexion: conexion.close()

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
@api_bp.route('/api/horario/<no_control>', methods=['GET'])
def obtener_horario(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Obtener el grupo del estudiante
            cursor.execute(
                "SELECT id_grupo FROM estudiante WHERE no_control = %s",
                (no_control,)
            )
            fila = cursor.fetchone()

            if not fila:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            id_grupo = fila[0]

            # 2. Nueva consulta SQL simplificada con LEFT JOIN y ordenamiento por día real
            sql = """
                SELECT 
                    cl.clase_id,
                    cl.materia,
                    COALESCE(g.grupo, 'Sin grupo') AS grupo,
                    GROUP_CONCAT(
                        CONCAT(cs.dia, ' ', SUBSTRING(cs.hora_inicio, 1, 5), '-', SUBSTRING(cs.hora_fin, 1, 5))
                        ORDER BY FIELD(cs.dia, 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom')
                        SEPARATOR ' | '
                    ) AS sesiones_unificadas
                FROM clases cl
                LEFT JOIN grupo g ON cl.id_grupo = g.id_grupo
                LEFT JOIN clase_sesion cs ON cl.clase_id = cs.clase_id
                WHERE cl.id_grupo = %s
                GROUP BY cl.clase_id, cl.materia, g.grupo
                ORDER BY cl.clase_id ASC
            """
            cursor.execute(sql, (id_grupo,))
            filas = cursor.fetchall()

            horario = []
            for r in filas:
                # Si la materia no tiene ninguna sesión en clase_sesion, evitamos el None
                sesiones = str(r[3]) if r[3] is not None else "Sin sesiones programadas"
                
                horario.append({
                    "clase_id": r[0],
                    "materia":  r[1] or "Sin materia",
                    "horario":  "Ver sesiones", 
                    "dias":     sesiones,  # Mandamos la cadena limpia "Lun 09:00-10:00 | Mar..."
                    "grupo":    r[2]
                })

            return jsonify(horario), 200

    except Exception as e:
        print(f"Error en /api/horario: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# ============================================================
# REGISTRO HUELLA
# ============================================================
@api_bp.route('/api/asistencia/huella_directa', methods=['POST'], strict_slashes=False)
def registrar_asistencia_huella():
    datos = request.get_json(silent=True)
    if not datos:
        return jsonify({"status": "error", "mensaje": "Datos no recibidos"}), 400

    # 🛠️ Tu truco técnico: el ID que manda el sensor es directamente el estudiante_id
    id_alumno_sensor = datos.get("huella_id") 

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Buscamos al alumno usando directamente su ID
            cursor.execute("SELECT estudiante_id, nombre, push_token FROM estudiante WHERE estudiante_id = %s", (id_alumno_sensor,))
            alumno = cursor.fetchone()

            if not alumno:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            est_id, nombre, token_alumno = alumno
            ahora = datetime.now()
            hora_msg = ahora.strftime('%I:%M %p')

            # Lógica de detección de Entrada / Salida
            sql_buscar_abierta = """
                SELECT entrada_id FROM entrada_huella 
                WHERE estudiante_id = %s AND hora_salida IS NULL 
                ORDER BY hora_entrada DESC LIMIT 1
            """
            cursor.execute(sql_buscar_abierta, (est_id,))
            registro_abierto = cursor.fetchone()

            if registro_abierto:
                id_registro = registro_abierto[0]
                cursor.execute("UPDATE entrada_huella SET hora_salida = %s WHERE entrada_id = %s", (ahora, id_registro))
                cursor.execute("UPDATE estudiante SET enLaEscuela = 0 WHERE estudiante_id = %s", (est_id,))
                texto_tipo = "Salida"
                cuerpo_notif = f"{nombre} ha registrado su SALIDA a las {hora_msg}."
            else:
                cursor.execute("INSERT INTO entrada_huella (estudiante_id, hora_entrada) VALUES (%s, %s)", (est_id, ahora))
                cursor.execute("UPDATE estudiante SET enLaEscuela = 1 WHERE estudiante_id = %s", (est_id,))
                texto_tipo = "Entrada"
                cuerpo_notif = f"{nombre} ha registrado su ENTRADA a las {hora_msg}."

            titulo_aviso = f"Aviso de {texto_tipo}"

            # 📱 El envío de la Push al cel ahora es OPCIONAL y está aislado para que no rompa nada
            if token_alumno and str(token_alumno).strip() != "" and token_alumno != "None":
                try:
                    enviar_push(token_alumno, titulo_aviso, cuerpo_notif)
                except Exception as push_err:
                    print(f"[WARN] No se pudo enviar la notificación push: {push_err}")

            # 💾 ¡LA CLAVE DE LA SOLUCIÓN! 
            # Sacamos la inyección del historial de notificaciones fuera del IF.
            # Ahora MySQL la guardará para TODOS los alumnos pase lo que pase con su celular.
            cursor.execute(
                "INSERT INTO notificaciones (estudiante_id, titulo, cuerpo, fecha) VALUES (%s, %s, %s, %s)",
                (est_id, titulo_aviso, cuerpo_notif, ahora)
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
        print(f"Error en /api/asistencia/huella_directa: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# CAMBIO DE CONTRASEÑA
# ============================================================
@api_bp.route('/api/alumno/cambiar_contrasena', methods=['PUT'])
def cambiar_contrasena_alumno():
    datos            = request.json
    no_control       = datos.get('no_control')
    nueva_contrasena = datos.get('nueva_contrasena')
    confirmar        = datos.get('confirmar_contrasena')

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


# ============================================================
# enLaEscuela
# ============================================================
@api_bp.route('/api/alumno/estado/<no_control>', methods=['GET'])
def obtener_estado_escuela(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT enLaEscuela FROM estudiante WHERE no_control = %s", (no_control,))
            resultado = cursor.fetchone()
            if resultado is not None:
                return jsonify({"enLaEscuela": resultado[0]}), 200
            else:
                return jsonify({"enLaEscuela": 0, "error": "No encontrado"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# JOB — REGISTRAR AUSENTES AUTOMÁTICAMENTE
# ============================================================
def registrar_ausentes_automatico():
    ahora       = datetime.now()
    hoy         = ahora.date()
    hora_actual = ahora.strftime('%H:%M')
    dia_hoy     = DIAS_MAP.get(ahora.weekday(), '')

    conexion = obtener_conexion()
    cursor = None
    try:
        cursor = conexion.cursor(dictionary=True)
        
        # 🌟 CORREGIDO: Cambiado cl.grupo por cl.id_grupo
        cursor.execute("""
            SELECT cs.clase_id, cl.id_grupo, CAST(cs.hora_fin AS CHAR) as hora_fin_str
            FROM clase_sesion cs
            JOIN clases cl ON cs.clase_id = cl.clase_id
            WHERE cs.dia = %s AND cs.hora_fin <= %s
        """, (dia_hoy, hora_actual))
        sesiones = cursor.fetchall()

        for sesion in sesiones:
            clase_id = sesion['clase_id']
            grupo_id = sesion['id_grupo']
            
            if not grupo_id:
                continue 

            # Usamos id_grupo que es tu columna real en la tabla estudiante
            cursor.execute(
                "SELECT estudiante_id FROM estudiante WHERE id_grupo = %s", (grupo_id,)
            )
            alumnos = cursor.fetchall()
            
            for alumno in alumnos:
                estudiante_id = alumno['estudiante_id']
                
                cursor.execute("""
                    SELECT 1 FROM asistencia_clase
                    WHERE estudiante_id = %s AND clase_id = %s AND DATE(fecha) = %s
                    LIMIT 1
                """, (estudiante_id, clase_id, hoy))
                
                if not cursor.fetchone():
                    cursor.execute("""
                        INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente)
                        VALUES (%s, %s, %s, 0)
                    """, (estudiante_id, clase_id, ahora.strftime('%Y-%m-%d %H:%M:%S')))
        
        conexion.commit()
        print("[JOB AUSENTES] Ejecutado con éxito absoluto y columnas correctas.")

    except Exception as e:
        print("====== ERRORE EN JOB AUSENTES ======")
        print(f"Mensaje: {str(e)}")
        import traceback
        traceback.print_exc()
        print("=====================================")
    finally:
        if cursor: cursor.close()
        if conexion: conexion.close()


# ============================================================
# REGISTROS DE ASISTENCIA — OBTENER (alumno)
# ============================================================
@api_bp.route('/api/registros/<no_control>', methods=['GET'])
def obtener_registros_asistencia(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "SELECT estudiante_id FROM estudiante WHERE no_control = %s",
                (no_control,)
            )
            fila = cursor.fetchone()
            if not fila:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            estudiante_id = fila[0]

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
            sql = """
                SELECT 
                    cl.materia,
                    c.primer_parcial,
                    c.segundo_parcial,
                    c.tercer_parcial
                FROM estudiante e
                JOIN clases cl ON cl.id_grupo = e.id_grupo
                LEFT JOIN calificaciones c 
                    ON c.clase_id = cl.clase_id 
                    AND c.estudiante_id = e.estudiante_id
                WHERE e.no_control = %s
                ORDER BY cl.materia ASC
            """
            cursor.execute(sql, (no_control,))
            filas = cursor.fetchall()
            boleta = []
            for r in filas:
                p1 = float(r[1]) if r[1] is not None else "-"
                p2 = float(r[2]) if r[2] is not None else "-"
                p3 = float(r[3]) if r[3] is not None else "-"
                valores_validos = [p for p in [p1, p2, p3] if isinstance(p, float)]
                promedio = round(sum(valores_validos) / len(valores_validos), 1) if valores_validos else "-"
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


# ============================================================
# NOTIFICACIONES
# ============================================================
@api_bp.route('/api/notificaciones/<no_control>', methods=['GET', 'POST'])
def gestionar_notificaciones_alumno(no_control):
    conexion = obtener_conexion()
    if not conexion:
        return jsonify({"status": "error", "mensaje": "Error de conexión a la base de datos"}), 500

    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "SELECT estudiante_id FROM estudiante WHERE no_control = %s", 
                (no_control,)
            )
            alumno = cursor.fetchone()
            print(f"DEBUG NOTIFICACIONES -> No. Control recibido: {no_control} | Alumno encontrado en BD: {alumno}")
            
            if not alumno:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado con ese número de control"}), 404

            estudiante_id = alumno[0]

            if request.method == 'POST':
                cursor.execute(
                    "UPDATE notificaciones SET leido = 1 WHERE estudiante_id = %s AND leido = 0",
                    (estudiante_id,)
                )
                conexion.commit()
                return jsonify({"status": "ok", "mensaje": "Notificaciones marcadas como leídas"}), 200

            sql = """
                SELECT 
                    notificacion_id, titulo, cuerpo, fecha, leido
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
                    "titulo":          r[1],
                    "cuerpo":          r[2],
                    "fecha":           r[3].strftime('%d/%m/%Y %H:%M:%S') if r[3] else None,
                    "leido":           bool(r[4])
                })

            return jsonify(historial), 200

    except Exception as e:
        if conexion: conexion.rollback()
        print(f"Error en gestionar_notificaciones_alumno: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# SCHEDULER
# ============================================================
_scheduler = BackgroundScheduler()
_scheduler.add_job(registrar_ausentes_automatico, 'interval', minutes=1)
_scheduler.start()
