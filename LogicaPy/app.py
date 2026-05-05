from flask import Flask, jsonify, send_from_directory, request, send_file
from procesos.generarqr import *
from conexiones.conexion import obtener_conexion
from datetime import datetime
from flask_cors import CORS
import os
import io
import base64
from functools import wraps
 
# Localizar la carpeta dist
base_dir = os.path.dirname(os.path.abspath(__file__))
dist_folder = os.path.abspath(os.path.join(base_dir, "..", "INTERFAZ", "dist"))
 
app = Flask(__name__, static_folder=dist_folder, static_url_path='')
CORS(app)
 
 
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
    return send_from_directory(os.path.join(app.static_folder, '_expo'), path)
 
 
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
@app.route('/api/login_maestro/', methods=['POST'])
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
@app.route('/api/login_alumno/', methods=['POST'])
def login_alumno():
    datos = request.json
    no_control = datos.get("id")
    password_ingresada = datos.get("password")
 
    conexion = obtener_conexion()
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
                if alumno[8] == password_ingresada:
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
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
 
 
# ============================================================
# REGISTRAR ASISTENCIA (por QR)
# ============================================================
@app.route('/api/asistencia/<no_control>/<aleatorio>', methods=['GET', 'POST'])
def registrar_asistencia(no_control, aleatorio):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "SELECT estudiante_id, nombre FROM estudiante WHERE no_control = %s",
                (no_control,)
            )
            alumno = cursor.fetchone()
 
            if alumno is not None:
                estudiante_db_id = alumno[0]
                sql_insert = "INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente) VALUES (%s, 1, %s, 1)"
                ahora = datetime.now()
                cursor.execute(sql_insert, (estudiante_db_id, ahora))
                conexion.commit()
 
                return jsonify({
                    "alumno": alumno[1],
                    "hora": ahora.strftime('%d/%m/%Y %H:%M'),
                    "mensaje": "Asistencia registrada correctamente"
                }), 200
            else:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404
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
# CALIFICACIONES — OBTENER (maestro)
# ============================================================
@app.route('/api/maestro/calificaciones/<no_maestro>', methods=['GET'])
def obtener_alumnos_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """
                SELECT 
                    e.no_control, e.nombre, e.ap_paterno, 
                    c.primer_parcial, c.segundo_parcial, c.tercer_parcial
                FROM estudiante e
                JOIN calificaciones c ON e.estudiante_id = c.estudiante_id
                WHERE c.maestro_id = %s
                ORDER BY e.ap_paterno ASC
            """
            cursor.execute(sql, (no_maestro,))
            resultados = cursor.fetchall()
 
            lista_alumnos = []
            for r in resultados:
                lista_alumnos.append({
                    "no_control": r[0],
                    "nombre": f"{r[2]} {r[1]}",
                    "p1": float(r[3]) if r[3] else 0.0,
                    "p2": float(r[4]) if r[4] else 0.0,
                    "p3": float(r[5]) if r[5] else 0.0
                })
            return jsonify(lista_alumnos), 200
    except Exception as e:
        print(f"Error: {e}")
        return jsonify([]), 500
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
                    "SELECT estudiante_id FROM estudiante WHERE no_control = %s",
                    (alumno.get('no_control'),)
                )
                res = cursor.fetchone()
                if res:
                    est_id = res[0]
                    sql_update = """
                        UPDATE calificaciones 
                        SET primer_parcial = %s, segundo_parcial = %s, tercer_parcial = %s
                        WHERE estudiante_id = %s
                    """
                    cursor.execute(sql_update, (
                        alumno.get('p1'),
                        alumno.get('p2'),
                        alumno.get('p3'),
                        est_id
                    ))
            conexion.commit()
            return jsonify({"status": "success"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
 
 
# ============================================================
# BOLETA ALUMNO
# ============================================================
@app.route('/api/boleta/<no_control>', methods=['GET'])
def obtener_boleta_alumno(no_control):
    conexion = obtener_conexion()
    if conexion is None:
        return jsonify({"error": "Error de conexión"}), 500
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
                JOIN clases cl ON c.id_grupo = e.id_grupo
                WHERE e.no_control = %s
            """
            cursor.execute(sql, (no_control,))
            rows = cursor.fetchall()
 
            boleta = []
            for r in rows:
                p1 = float(r[1]) if r[1] is not None else 0.0
                p2 = float(r[2]) if r[2] is not None else 0.0
                p3 = float(r[3]) if r[3] is not None else 0.0
                promedio = round((p1 + p2 + p3) / 3, 1)
                boleta.append({
                    "materia": r[0],
                    "p1": p1,
                    "p2": p2,
                    "p3": p3,
                    "promedio": promedio
                })
            return jsonify(boleta), 200
    except Exception as e:
        print(f"Error al obtener boleta: {e}")
        return jsonify({"error": str(e)}), 500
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
                'CBTIS149'  # Contraseña temporal inicial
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

# ============================================================
# REGISTRO DE ASISTENCIA POR ID DE HUELLA ÚNICO
# ============================================================
@app.route('/api/asistencia/huella_directa', methods=['POST'])
def registrar_asistencia_huella():
    datos = request.get_json(silent=True)
    
    # Manejo de error si no hay JSON (común al probar en navegador)
    if not datos:
        return jsonify({"status": "error", "mensaje": "Se requiere envío de datos JSON"}), 400

    id_alumno_sensor = datos.get("huella_id") 

    if not id_alumno_sensor:
        return jsonify({"status": "error", "mensaje": "ID de alumno no proporcionado"}), 400

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Verificar que el alumno exista
            sql_busqueda = "SELECT estudiante_id, nombre FROM estudiante WHERE estudiante_id = %s"
            cursor.execute(sql_busqueda, (id_alumno_sensor,))
            alumno = cursor.fetchone()

            if not alumno:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404

            est_id, nombre = alumno
            ahora = datetime.now()

            # 2. BUSCAR REGISTRO ABIERTO (Entró pero no ha salido)
            # Buscamos el registro más reciente de este alumno donde hora_salida sea NULL
            sql_buscar_abierta = """
                SELECT hora_entrada FROM entrada_huella 
                WHERE estudiante_id = %s AND hora_salida IS NULL 
                ORDER BY hora_entrada DESC LIMIT 1
            """
            cursor.execute(sql_buscar_abierta, (est_id,))
            registro_abierto = cursor.fetchone()

            if registro_abierto:
                # 3. ACCIÓN: REGISTRAR SALIDA
                # Actualizamos el renglón donde la hora_entrada coincida con la que encontramos
                hora_entrada_ref = registro_abierto[0]
                sql_update = """
                    UPDATE entrada_huella 
                    SET hora_salida = %s 
                    WHERE estudiante_id = %s AND hora_entrada = %s AND hora_salida IS NULL
                """
                cursor.execute(sql_update, (ahora, est_id, hora_entrada_ref))
                texto_tipo = "Salida"
                tipo_num = 1
            else:
                # 4. ACCIÓN: REGISTRAR ENTRADA
                # No hay registros pendientes, inyectamos una nueva fila
                sql_insert = """
                    INSERT INTO entrada_huella (estudiante_id, hora_entrada, tipo) 
                    VALUES (%s, %s, %s)
                """
                # Mantenemos el 'tipo' en 0 para entrada por compatibilidad con tu esquema anterior
                cursor.execute(sql_insert, (est_id, ahora, 0))
                texto_tipo = "Entrada"
                tipo_num = 0

            conexion.commit()
            
            return jsonify({
                "status": "ok",
                "mensaje": f"{texto_tipo} registrada para {nombre}",
                "tipo": tipo_num,
                "hora": ahora.strftime('%H:%M:%S')
            }), 200

    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# ARRANQUE
# ============================================================
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    app.run(host='0.0.0.0', port=port)