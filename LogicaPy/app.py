from flask import Flask, jsonify, send_from_directory, request, send_file
from procesos.generarqr import *
from conexiones.conexion import obtener_conexion
from datetime import datetime
from flask_cors import CORS
from apscheduler.schedulers.background import BackgroundScheduler
import os
import io
import base64
from functools import wraps
import firebase_admin
from firebase_admin import credentials, messaging
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from exponent_server_sdk import PushClient, PushMessage

 
# Localizar la carpeta dist
base_dir = os.path.dirname(os.path.abspath(__file__))
dist_folder = os.path.abspath(os.path.join(base_dir, "..", "INTERFAZ", "dist"))
app = Flask(__name__, static_folder=dist_folder, static_url_path='')
CORS(app)
 
"""# Reemplaza tu función get_user_identifier por esta:
def get_user_identifier():
    # Para el login, usamos solo la IP para no interferir con la lectura del JSON
    if request.path in ['/api/login_alumno/', '/api/login_maestro/']:
        return get_remote_address()
    
    # Para otras rutas que usen el Header
    no_control = request.headers.get("X-No-Control")
    if no_control:
        return f"user:{no_control}"
        
    return get_remote_address()

limiter = Limiter(
    get_user_identifier,
    app=app,
    default_limits=["300 per day", "30 per minute"],
    storage_uri="memory://"
)

@app.errorhandler(429)
def ratelimit_handler(e):
    return jsonify({
        "status": "error",
        "code": 429,
        "mensaje": "Demasiadas solicitudes. Por favor espera un momento e intenta de nuevo."
    }), 429"""
 
# ============================================================
# DECORADOR DE ROL
# ============================================================
def requiere_rol(*roles_permitidos):
    def decorador(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            rol = request.headers.get('X-Rol')
            if not rol or int(rol) not in roles_permitidos:
                return jsonify({"status": "error", "mensaje": "Acceso denegado"}), 403
            return f(*args, **kwargs)
        return wrapper
    return decorador
 
@app.route('/api/guardar_token', methods=['POST'])
def guardar_token():
    datos = request.json
    no_control = datos.get('no_control')
    token = datos.get('token')
    
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Asegúrate de tener la columna push_token en tu tabla estudiante
            cursor.execute("UPDATE estudiante SET push_token = %s WHERE no_control = %s", (token, no_control))
        conexion.commit()
        return jsonify({"status": "ok"}), 200
    finally:
        conexion.close()


import requests

def enviar_notificacion_expo(push_token, titulo, mensaje):
    url = "https://exp.host/--/api/v2/push/send"
    payload = {
        "to": push_token,
        "title": titulo,
        "body": mensaje,
        "sound": "default",
        "data": {"click_action": "FLUTTER_NOTIFICATION_CLICK"}
    }
    
    res = requests.post(url, json=payload)
    return res.json()

# Ejemplo de uso cuando el alumno registra entrada:
# token_alumno = "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
# enviar_notificacion_expo(token_alumno, "¡Bienvenido!", "Se ha registrado tu entrada al plantel.")

# ============================================================
# RUTAS ESTÁTICAS
# ============================================================


@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')
 
@app.route('/login')
def login_page():
    return send_from_directory(app.static_folder, 'login.html')
 
@app.route('/<path:path>')
def send_static(path):
    full_path = os.path.join(app.static_folder, path)
    if os.path.exists(full_path):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')
 
 
# ============================================================
# CÓDIGO QR
# ============================================================
@app.route('/api/get_qr/<no_control>/<aleatorio>')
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
# LOGIN MAESTRO
# ============================================================
@app.route('/api/login_maestro', methods=['POST'])

def ingresarMaestro():
    datos = request.json
    numero_Maestro = datos.get("id")
    password_ingresada = datos.get('password')
 
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "SELECT nombre, ap_paterno, ap_materno, contrasena, esAdmin FROM maestros WHERE no_maestro = %s",
                (numero_Maestro,)
            )
            maestro = cursor.fetchone()
            if maestro is not None:
                if maestro[3] == password_ingresada:
                    return jsonify({
                        "nombreProfesor": maestro[0],
                        "ap_pat": maestro[1],
                        "ap_mat": maestro[2],
                        "esAdmin": maestro[4],
                        "mensaje": "Profesor encontrado"
                    }), 200
                else:
                    return jsonify({"status": "error", "mensaje": "Contraseña incorrecta"}), 401
            else:
                return jsonify({"status": "error", "mensaje": "Profesor no encontrado"}), 404
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
 
 
# ============================================================
# LOGIN ALUMNO
# ============================================================
@app.route('/api/login_alumno', methods=['POST'])

@app.route('/api/login_alumno', methods=['POST'])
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
# REGISTRAR ASISTENCIA (por QR)
# 0 = Ausente | 1 = Presente | 2 = Tardanza (después de 6 min)
# ============================================================
@app.route('/api/asistencia/<no_control>/<aleatorio>', methods=['GET', 'POST'])
def registrar_asistencia(no_control, aleatorio):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Buscar al alumno y su grupo
            cursor.execute(
                "SELECT estudiante_id, nombre, id_grupo FROM estudiante WHERE no_control = %s",
                (no_control,)
            )
            alumno = cursor.fetchone()

            if alumno is None:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            estudiante_db_id = alumno[0]
            nombre_alumno    = alumno[1]
            id_grupo         = alumno[2]
            ahora            = datetime.now()

            # 2. Buscar qué clase le toca AHORA según el horario de su grupo
            cursor.execute(
                "SELECT clase_id, Horario FROM clases WHERE id_grupo = %s",
                (id_grupo,)
            )
            clases_grupo = cursor.fetchall()

            clase_activa_id  = None
            minutos_tardanza = 6  # <-- cambia este número si quieres más o menos tolerancia

            for clase in clases_grupo:
                clase_id = clase[0]
                horario  = clase[1]  # JSON: "07:00-09:00" o None

                if not horario:
                    continue

                # Limpiar el string del JSON (quita comillas si las tiene)
                horario_str = str(horario).strip().strip('"')

                # Separar por guión (acepta – o -)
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

                # La clase está activa si la hora actual está dentro del rango
                if hora_inicio <= ahora and (hora_fin is None or ahora <= hora_fin):
                    clase_activa_id = clase_id

                    # Calcular si es Presente o Tardanza
                    diferencia_minutos = (ahora - hora_inicio).total_seconds() / 60
                    estado = 1 if diferencia_minutos <= minutos_tardanza else 2
                    break

            # Si no encontró clase activa, usar clase_id=1 y marcar Presente
            if clase_activa_id is None:
                clase_activa_id = 1
                estado = 1

            # 3. Verificar si ya existe registro HOY para esta clase
            cursor.execute(
                """
                SELECT asistencia_id FROM asistencia_clase 
                WHERE estudiante_id = %s AND clase_id = %s AND DATE(fecha) = %s
                """,
                (estudiante_db_id, clase_activa_id, ahora.date())
            )
            ya_existe = cursor.fetchone()

            if ya_existe:
                estado_texto = 'Presente' if estado == 1 else 'Tardanza'
                return jsonify({
                    "alumno":  nombre_alumno,
                    "hora":    ahora.strftime('%d/%m/%Y %H:%M'),
                    "estado":  estado_texto,
                    "mensaje": "Asistencia ya registrada anteriormente"
                }), 200

            # 4. Insertar el registro (solo si no existe)
            cursor.execute(
                "INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente) VALUES (%s, %s, %s, %s)",
                (estudiante_db_id, clase_activa_id, ahora, estado)
            )
            conexion.commit()



            estado_texto = 'Presente' if estado == 1 else 'Tardanza'
            return jsonify({
                "alumno":   nombre_alumno,
                "hora":     ahora.strftime('%d/%m/%Y %H:%M'),
                "estado":   estado_texto,
                "mensaje":  f"Asistencia registrada: {estado_texto}"
            }), 200

    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
# ============================================================
# HISTORIAL DE ENTRADAS (huella)
# ============================================================
@app.route('/api/historial/<no_control>', methods=['GET'])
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
# FOTO DE PERFIL — SUBIR (admin)
# ============================================================
@app.route('/api/upload_foto/<no_control>', methods=['POST'])
def upload_foto(no_control):
    print(request.files) # <--- AGREGA ESTO para ver los logs en Railway
    if 'foto' not in request.files:
        return jsonify({"status": "error", "mensaje": "No se envió ningún archivo (campo 'foto')"}), 400
 
    archivo = request.files['foto']
 
    if archivo.filename == '':
        return jsonify({"status": "error", "mensaje": "El archivo está vacío"}), 400
 
    tipos_permitidos = {'image/jpeg', 'image/png', 'image/webp'}
    if archivo.mimetype not in tipos_permitidos:
        return jsonify({"status": "error", "mensaje": "Solo se permiten imágenes JPG, PNG o WEBP"}), 400
 
    datos_imagen = archivo.read()
 
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "UPDATE estudiante SET foto = %s WHERE no_control = %s",
                (datos_imagen, no_control)
            )
            if cursor.rowcount == 0:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Foto actualizada correctamente"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
 
 
# ============================================================
# FOTO DE PERFIL — OBTENER
# ============================================================
@app.route('/api/get_foto/<no_control>', methods=['GET'])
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
# CALIFICACIONES — ACTUALIZAR (maestro)
# ============================================================
@app.route('/api/maestro/actualizar_nota', methods=['POST'])
def actualizar_nota():
    datos_recibidos = request.json
    lista_alumnos = datos_recibidos.get('alumnos', [])

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            for alumno in lista_alumnos:
                cursor.execute(
                    """
                    UPDATE calificaciones 
                    SET primer_parcial = %s, segundo_parcial = %s, tercer_parcial = %s
                    WHERE calificaciones_id = %s
                    """,
                    (
                        alumno.get('p1'),
                        alumno.get('p2'),
                        alumno.get('p3'),
                        alumno.get('calificaciones_id')
                    )
                )
            conexion.commit()
            return jsonify({"status": "success"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
 
 
# ============================================================
# CALIFICACIONES — OBTENER (maestro)
# ============================================================
@app.route('/api/maestro/calificaciones/<no_maestro>', methods=['GET'])
def obtener_alumnos_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """
                SELECT 
                    e.no_control,
                    e.nombre,
                    e.ap_paterno,
                    c.primer_parcial,
                    c.segundo_parcial,
                    c.tercer_parcial,
                    c.calificaciones_id
                FROM calificaciones c
                JOIN estudiante e ON c.estudiante_id = e.estudiante_id
                WHERE c.maestro_id = %s
                ORDER BY e.ap_paterno ASC
            """
            cursor.execute(sql, (no_maestro,))
            resultados = cursor.fetchall()

            lista_alumnos = []
            for r in resultados:
                lista_alumnos.append({
                    "no_control":        r[0],
                    "nombre":            f"{r[2]} {r[1]}",
                    "p1":                float(r[3]) if r[3] else 0.0,
                    "p2":                float(r[4]) if r[4] else 0.0,
                    "p3":                float(r[5]) if r[5] else 0.0,
                    "calificaciones_id": r[6]
                })
            return jsonify(lista_alumnos), 200
    except Exception as e:
        print(f"Error: {e}")
        return jsonify([]), 500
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
@app.route('/api/horario/<no_control>', methods=['GET'])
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


# ============================================================
# HORARIO MAESTRO – OBTENER
# ============================================================
# Devuelve todas las clases asignadas al maestro.
# Hace JOIN con grupo para obtener el nombre del grupo.
# Usa JSON_UNQUOTE porque Horario y Dias son columnas JSON.
#
# Respuesta: [ { clase_id, materia, grupo, horario, dias } ]
# ============================================================
@app.route('/api/maestro/horario/<no_maestro>', methods=['GET'])
def obtener_horario_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:

            cursor.execute(
                "SELECT no_maestro FROM maestros WHERE no_maestro = %s",
                (no_maestro,)
            )
            if not cursor.fetchone():
                return jsonify({"status": "error", "mensaje": "Maestro no encontrado"}), 404

            sql = """
                SELECT
                    cl.clase_id,
                    cl.materia,
                    COALESCE(g.grupo, 'Sin grupo')       AS grupo,
                    JSON_UNQUOTE(COALESCE(cl.Horario, '"--"')) AS horario,
                    JSON_UNQUOTE(COALESCE(cl.Dias,    '"--"')) AS dias
                FROM clases cl
                LEFT JOIN grupo g ON cl.id_grupo = g.id_grupo
                WHERE cl.maestro_id = %s
                ORDER BY cl.clase_id ASC
            """
            cursor.execute(sql, (no_maestro,))
            filas = cursor.fetchall()

            clases = []
            for r in filas:
                clases.append({
                    "clase_id": r[0],
                    "materia":  r[1] or "Sin materia",
                    "grupo":    r[2],
                    "horario":  str(r[3]),
                    "dias":     str(r[4])
                })

            return jsonify(clases), 200

    except Exception as e:
        print(f"Error en GET /api/maestro/horario: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# HORARIO MAESTRO – ACTUALIZAR
# ============================================================
# Permite al maestro editar el Horario y los Dias de una
# clase específica (identificada por clase_id).
# Solo puede editar sus propias clases (verifica maestro_id).
#
# Body JSON esperado: { "horario": "07:00–09:00", "dias": "Lun–Mié" }
# ============================================================
@app.route('/api/maestro/horario/<no_maestro>/<int:clase_id>', methods=['PUT'])
def actualizar_horario_maestro(no_maestro, clase_id):
    datos = request.json
    nuevo_horario = datos.get("horario")
    nuevos_dias   = datos.get("dias")

    if not nuevo_horario or not nuevos_dias:
        return jsonify({"status": "error", "mensaje": "Faltan campos horario o dias"}), 400

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:

            # Verifica que la clase pertenezca a este maestro
            cursor.execute(
                "SELECT clase_id FROM clases WHERE clase_id = %s AND maestro_id = %s",
                (clase_id, no_maestro)
            )
            if not cursor.fetchone():
                return jsonify({"status": "error", "mensaje": "Clase no encontrada o no autorizada"}), 404

            # Guarda como JSON string porque la columna es de tipo JSON
            cursor.execute(
                "UPDATE clases SET Horario = %s, Dias = %s WHERE clase_id = %s",
                (f'"{nuevo_horario}"', f'"{nuevos_dias}"', clase_id)
            )
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Horario actualizado"}), 200

    except Exception as e:
        print(f"Error en PUT /api/maestro/horario: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# ACME: ALUMNOS
# ============================================================


@app.route('/api/admin/alumnos', methods=['POST'])
def agregar_alumno():
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Insertamos los datos básicos. La base de datos genera el ID autoincremental.
            sql = """INSERT INTO estudiante (no_control, nombre, ap_paterno, ap_materno, id_grupo, contrasena) 
                     VALUES (%s, %s, %s, %s, %s, %s)"""
            cursor.execute(sql, (
                datos.get('no_control'),
                datos.get('nombre'),
                datos.get('ap_paterno'),
                datos.get('ap_materno'),
                datos.get('id_grupo'),
                '12345'  # Contraseña temporal inicial
            ))
            nuevo_id = cursor.lastrowid # Obtenemos el ID que acaba de generar la BD
            conexion.commit()
            
            return jsonify({
                "status": "ok", 
                "id_para_huella": nuevo_id, # Este es el número que usarás en C#
                "mensaje": f"Alumno registrado con ID de huella: {nuevo_id}"
            }), 201
    finally:
        conexion.close()

@app.route('/api/admin/alumnos/<no_control>', methods=['GET'])
def consultar_alumno(no_control):
    conexion = obtener_conexion()
    try:
        # Usar DictCursor si es posible, o mapear manualmente:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT no_control, nombre, ap_paterno, ap_materno, id_grupo FROM estudiante WHERE no_control = %s", (no_control,))
            alumno = cursor.fetchone()
            if alumno:
                # Mapeo manual para que la App reciba nombres de campos, no solo valores
                datos = {
                    "no_control": alumno[0],
                    "nombre": alumno[1],
                    "ap_paterno": alumno[2],
                    "ap_materno": alumno[3],
                    "id_grupo": alumno[4]
                }
                return jsonify({"status": "ok", "datos": datos}), 200
            return jsonify({"status": "error", "mensaje": "No encontrado"}), 404
    finally:
        conexion.close()


# MODIFICAR (M)
@app.route('/api/admin/alumnos/<no_control>', methods=['PUT'])
def modificar_alumno(no_control):
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """UPDATE estudiante SET nombre=%s, ap_paterno=%s, ap_materno=%s, id_grupo=%s 
                     WHERE no_control=%s"""
            cursor.execute(sql, (datos['nombre'], datos['ap_paterno'], datos['ap_materno'], datos['id_grupo'], no_control))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Alumno actualizado"}), 200
    finally:
        conexion.close()

# ELIMINAR (E)
@app.route('/api/admin/alumnos/<no_control>', methods=['DELETE'])
def eliminar_alumno(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("DELETE FROM estudiante WHERE no_control = %s", (no_control,))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Alumno eliminado"}), 200
    finally:
        conexion.close()



# ============================================================
# ACME: GRUPOS
# ============================================================

@app.route('/api/admin/grupos', methods=['POST'])
def agregar_grupo():
    datos = request.json
    if not datos.get('grupo'):
        return jsonify({"status": "error", "mensaje": "El nombre del grupo es obligatorio"}), 400
        
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = "INSERT INTO grupo (grupo, aula, especialidad) VALUES (%s, %s, %s)"
            cursor.execute(sql, (datos.get('grupo'), datos.get('aula'), datos.get('especialidad')))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Grupo creado exitosamente"}), 201
    except Exception as e:
        # Esto atrapará si el grupo ya existe (si tienes un UNIQUE en la BD)
        return jsonify({"status": "error", "mensaje": "Error en la BD: " + str(e)}), 500
    finally:
        conexion.close()

# 2. CONSULTAR (C)
@app.route('/api/admin/grupos/<int:id_grupo>', methods=['GET'])
def consultar_grupo(id_grupo):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT id_grupo, grupo, aula, especialidad FROM grupo WHERE id_grupo = %s", (id_grupo,))
            fila = cursor.fetchone()
            if fila:
                return jsonify({
                    "id_grupo": fila[0],
                    "grupo": fila[1],
                    "aula": fila[2],
                    "especialidad": fila[3]
                }), 200
            return jsonify({"status": "error", "mensaje": "Grupo no encontrado"}), 404
    finally:
        conexion.close()

# 3. MODIFICAR (M)
@app.route('/api/admin/grupos/<int:id_grupo>', methods=['PUT'])
def modificar_grupo(id_grupo):
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """UPDATE grupo 
                     SET grupo = %s, aula = %s, especialidad = %s 
                     WHERE id_grupo = %s"""
            cursor.execute(sql, (
                datos.get('grupo'),
                datos.get('aula'),
                datos.get('especialidad'),
                id_grupo
            ))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Grupo actualizado correctamente"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# 4. ELIMINAR (E)
@app.route('/api/admin/grupos/<int:id_grupo>', methods=['DELETE'])
def eliminar_grupo(id_grupo):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Opcional: Verificar si hay alumnos antes de borrar
            cursor.execute("SELECT COUNT(*) FROM estudiante WHERE id_grupo = %s", (id_grupo,))
            cantidad = cursor.fetchone()[0]
            
            if cantidad > 0:
                return jsonify({
                    "status": "error", 
                    "mensaje": f"No se puede eliminar: hay {cantidad} alumnos inscritos en este grupo."
                }), 400

            cursor.execute("DELETE FROM grupo WHERE id_grupo = %s", (id_grupo,))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Grupo eliminado"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# ACME: MAESTROS
# ============================================================

# 1. AGREGAR (A)
@app.route('/api/admin/maestros', methods=['POST'])
def agregar_maestro():
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # maestro_id es la PK (Auto_increment)
            # no_maestro es el número de nómina o control del docente
            sql = """INSERT INTO maestros (nombre, ap_paterno, ap_materno, contrasena, no_maestro, esAdmin) 
                     VALUES (%s, %s, %s, %s, %s, %s)"""
            cursor.execute(sql, (
                datos.get('nombre'),
                datos.get('ap_paterno'),
                datos.get('ap_materno'),
                datos.get('contrasena', 'MAESTRO123'), # Contraseña por defecto si no se envía
                datos.get('no_maestro'),
                datos.get('esAdmin', 0) # 0 por defecto (no admin)
            ))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Maestro registrado correctamente"}), 201
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# 2. CONSULTAR (C) - Buscamos por no_maestro que es lo que el admin suele tener a la mano
@app.route('/api/admin/maestros/<no_maestro>', methods=['GET'])
def consultar_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """SELECT maestro_id, nombre, ap_paterno, ap_materno, no_maestro, esAdmin 
                     FROM maestros WHERE no_maestro = %s"""
            cursor.execute(sql, (no_maestro,))
            maestro = cursor.fetchone()
            if maestro:
                return jsonify({
                    "maestro_id": maestro[0],
                    "nombre": maestro[1],
                    "ap_paterno": maestro[2],
                    "ap_materno": maestro[3],
                    "no_maestro": maestro[4],
                    "esAdmin": maestro[5]
                }), 200
            return jsonify({"status": "error", "mensaje": "Maestro no encontrado"}), 404
    finally:
        conexion.close()

# MODIFICAR MAESTRO (M) - Ahora usa no_maestro
@app.route('/api/admin/maestros/<no_maestro>', methods=['PUT'])
def modificar_maestro(no_maestro):
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Quitamos el maestro_id de la clausula WHERE y usamos no_maestro
            sql = """UPDATE maestros 
                     SET nombre=%s, ap_paterno=%s, ap_materno=%s, esAdmin=%s 
                     WHERE no_maestro=%s"""
            cursor.execute(sql, (
                datos.get('nombre'),
                datos.get('ap_paterno'),
                datos.get('ap_materno'),
                datos.get('esAdmin'),
                no_maestro # Usamos el parámetro de la URL
            ))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Datos del docente actualizados"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# ELIMINAR MAESTRO (E) - Ahora usa no_maestro
@app.route('/api/admin/maestros/<no_maestro>', methods=['DELETE'])
def eliminar_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Primero necesitamos el ID interno para checar las clases
            cursor.execute("SELECT maestro_id FROM maestros WHERE no_maestro = %s", (no_maestro,))
            fila = cursor.fetchone()
            if not fila:
                return jsonify({"status": "error", "mensaje": "Maestro no encontrado"}), 404
            
            maestro_id = fila[0]

            cursor.execute("SELECT COUNT(*) FROM clases WHERE maestro_id = %s", (maestro_id,))
            clases_asignadas = cursor.fetchone()[0]

            if clases_asignadas > 0:
                return jsonify({
                    "status": "error", 
                    "mensaje": f"No se puede eliminar: tiene {clases_asignadas} clases asignadas."
                }), 400

            cursor.execute("DELETE FROM maestros WHERE no_maestro = %s", (no_maestro,))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Maestro eliminado del sistema"}), 200
    finally:
        conexion.close()


# ============================================================
# REGISTRO DE ASISTENCIA POR ID DE HUELLA ÚNICO
# ============================================================

@app.route('/api/asistencia/huella_directa', methods=['GET','POST'])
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

# ============================================================
# REGISTROS DE ASISTENCIA — OBTENER (alumno)
# Devuelve el historial de asistencia del alumno con estado:
# 0=Ausente | 1=Presente | 2=Tardanza
# ============================================================
@app.route('/api/registros/<no_control>', methods=['GET'])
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

            # Traer todos sus registros con el nombre de la materia
            sql = """
                SELECT 
                    ac.fecha,
                    ac.presente,
                    cl.materia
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
                fecha_dt  = r[0]   # datetime
                presente  = r[1]   # 0, 1 o 2
                materia   = r[2] or 'Sin materia'

                registros.append({
                    "fecha":   fecha_dt.strftime('%d %b %Y') if fecha_dt else '--',
                    "hora":    fecha_dt.strftime('%H:%M')    if fecha_dt else '--:--',
                    "estado":  ESTADOS.get(presente, 'Ausente'),
                    "materia": materia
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
@app.route('/api/boleta/<no_control>', methods=['GET'])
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
                p1 = float(r[1]) if r[1] is not None else 0.0
                p2 = float(r[2]) if r[2] is not None else 0.0
                p3 = float(r[3]) if r[3] is not None else 0.0
                promedio = round((p1 + p2 + p3) / 3, 1)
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
# CAMBIAR CONTRASEÑA — ALUMNO
# ============================================================
@app.route('/api/alumno/cambiar_contrasena', methods=['PUT'])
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


# ============================================================
# CAMBIAR CONTRASEÑA — MAESTRO
# ============================================================
@app.route('/api/maestro/cambiar_contrasena', methods=['PUT'])
def cambiar_contrasena_maestro():
    datos = request.json
    no_maestro        = datos.get('no_maestro')
    nueva_contrasena  = datos.get('nueva_contrasena')
    confirmar         = datos.get('confirmar_contrasena')

    if not no_maestro or not nueva_contrasena or not confirmar:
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
                "UPDATE maestros SET contrasena = %s WHERE no_maestro = %s",
                (nueva_contrasena, no_maestro)
            )
            if cursor.rowcount == 0:
                return jsonify({"status": "error", "mensaje": "Maestro no encontrado"}), 404
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Contraseña actualizada"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()



# ============================================================
# ASISTENCIAS  — MAESTRO
# ============================================================
@app.route('/api/maestro/asistencias_hoy/<no_maestro>', methods=['GET'])
def asistencias_hoy_maestro(no_maestro):
    hoy = datetime.now().date()
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """
                SELECT 
                    e.nombre,
                    e.ap_paterno,
                    e.ap_materno,
                    cl.materia,
                    cl.clase_id,
                    COALESCE(ac.presente, 0) AS presente,
                    e.estudiante_id,
                    e.no_control,
                    ac.asistencia_id
                FROM clases cl
                JOIN grupo g ON cl.id_grupo = g.id_grupo
                JOIN estudiante e ON e.id_grupo = g.id_grupo
                LEFT JOIN asistencia_clase ac 
                    ON ac.estudiante_id = e.estudiante_id 
                    AND ac.clase_id = cl.clase_id 
                    AND DATE(ac.fecha) = %s
                WHERE cl.maestro_id = %s
                ORDER BY cl.materia ASC, e.ap_paterno ASC
            """
            cursor.execute(sql, (hoy, no_maestro))
            filas = cursor.fetchall()

            ESTADOS = {0: 'Ausente', 1: 'Presente', 2: 'Tardanza'}

            resultado = []
            for r in filas:
                resultado.append({
                    "nombre":        f"{r[1]} {r[2]}, {r[0]}",
                    "materia":       r[3] or "Sin materia",
                    "clase_id":      r[4],
                    "estado":        ESTADOS.get(int(r[5]), 'Ausente'),
                    "estudiante_id": r[6],
                    "no_control":    r[7],
                    "asistencia_id": r[8]
                })

            return jsonify(resultado), 200

    except Exception as e:
        print(f"Error en /api/maestro/asistencias_hoy: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# PASAR LISTA MANUAL — MAESTRO
# ============================================================
@app.route('/api/maestro/pasar_lista', methods=['POST'])
def pasar_lista():
    datos = request.json
    alumnos = datos.get('alumnos', [])
    ahora = datetime.now()

    ESTADOS = {'Presente': 1, 'Tardanza': 2, 'Ausente': 0}

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            for alumno in alumnos:
                estado_num   = ESTADOS.get(alumno.get('estado', 'Ausente'), 0)
                estudiante_id = alumno.get('estudiante_id')
                clase_id      = alumno.get('clase_id')
                asistencia_id = alumno.get('asistencia_id')

                if asistencia_id:
                    # Ya existe registro — solo actualizar
                    cursor.execute(
                        "UPDATE asistencia_clase SET presente = %s WHERE asistencia_id = %s",
                        (estado_num, asistencia_id)
                    )
                else:
                    # No existe — insertar nuevo
                    cursor.execute(
                        """
                        INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente)
                        VALUES (%s, %s, %s, %s)
                        """,
                        (estudiante_id, clase_id, ahora, estado_num)
                    )
            conexion.commit()
            return jsonify({"status": "success"}), 200

    except Exception as e:
        print(f"Error en /api/maestro/pasar_lista: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


@app.route('/api/alumno/estado/<no_control>', methods=['GET'])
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
# Obtener la ruta de la carpeta actual
directorio_actual = os.path.dirname(os.path.abspath(__file__))
ruta_final = os.path.join(directorio_actual, "firebase-key.json")

# Solo inicializar si el archivo existe
if os.path.exists(ruta_final):
    if not firebase_admin._apps:
        cred = credentials.Certificate(ruta_final)
        firebase_admin.initialize_app(cred)
        print("✅ Firebase inicializado correctamente")
else:
    print(f"❌ ERROR: El archivo no se encuentra en: {ruta_final}")

# 2. Función para enviar la notificación
def enviar_push(token_destino, titulo, mensaje):
    try:
        message = messaging.Message(
            notification=messaging.Notification(
                title=titulo,
                body=mensaje,
            ),
            token=token_destino,
        )
        response = messaging.send(message)
        print('Notificación enviada con éxito:', response)
        return True
    except Exception as e:
        print('Error enviando notificación:', e)
        return False

def disparar_notificacion_prueba(token_dispositivo):
    """
    Envía una notificación push con prioridad alta.
    """
    # Configuramos el mensaje con prioridad alta para que "despierte" al móvil
    mensaje = messaging.Message(
        notification=messaging.Notification(
            title="🔔 Prueba de Sistema",
            body="El proceso de notificación automática funciona correctamente.",
        ),
        android=messaging.AndroidConfig(
            priority='high',
            notification=messaging.AndroidNotification(
                sound='default',
                default_sound=True,
                notification_priority='PRIORITY_MAX'
            ),
        ),
        token=token_dispositivo,
    )

TOKEN_MI_CEL = "ExponentPushToken[lpuTFnE5UBro16u_XQ_0jF]"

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

# 1. Función auxiliar para enviar (mantenla fuera de la ruta para reusarla)
def enviar_notificacion_expo(token_expo, titulo, mensaje):
    try:
        response = PushClient().publish(
            PushMessage(to=token_expo, title=titulo, body=mensaje)
        )
        print(f"✅ Notificación de login enviada a {token_expo}")
    except Exception as e:
        print(f"❌ Error al enviar notificación: {e}")


# ============================================================
# SCHEDULER — inicia con gunicorn y con python directo
# ============================================================
_scheduler = BackgroundScheduler()
_scheduler.add_job(registrar_ausentes_automatico, 'interval', minutes=1)
_scheduler.start()

# ============================================================
# ARRANQUE
# ============================================================
if __name__ == "__main__":
    disparar_notificacion_prueba(TOKEN_MI_CEL)
    port = int(os.environ.get("PORT", 8080))
    app.run(host='0.0.0.0', port=port)