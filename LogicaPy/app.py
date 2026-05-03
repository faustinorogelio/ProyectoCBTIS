from flask import Flask, render_template, jsonify, send_from_directory, request, send_file
from procesos.generarqr import *
from conexiones.conexion import obtener_conexion
from datetime import datetime
from flask_cors import CORS
import os
import io
from functools import wraps

# Localizar la carpeta dist
base_dir = os.path.dirname(os.path.abspath(__file__))
# Si app.py está en logicapy/, subimos un nivel para ir a INTERFAZ/dist
dist_folder = os.path.abspath(os.path.join(base_dir, "..", "INTERFAZ", "dist"))

app = Flask(__name__, static_folder=dist_folder, static_url_path='')

CORS(app)  # Habilita CORS para todas las rutas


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
# RUTAS ESTÁTICAS (interfaz web)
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
                "SELECT nombre, ap_paterno, ap_materno, contrasena FROM maestros WHERE no_maestro = %s",
                (numero_Maestro,)
            )
            maestro = cursor.fetchone()
            if maestro is not None:
                if maestro[3] == password_ingresada:
                    return jsonify({
                        "nombreProfesor": maestro[0],
                        "ap_pat": maestro[1],
                        "ap_mat": maestro[2],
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
            cursor.execute("SELECT * FROM estudiante WHERE no_control = %s", (no_control,))
            alumno = cursor.fetchone()

            if alumno:
                if alumno[8] == password_ingresada:
                    return jsonify({
                        "id": alumno[0],
                        "no_control": alumno[1],
                        "nombre": alumno[2],
                        "ap_pat": alumno[3],
                        "ap_mat": alumno[4],
                        "grado": alumno[5],
                        "grupo": alumno[6],
                        "turno": alumno[7],
                        "activo": alumno[9]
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
# IMPORTANTE: Antes de usar este endpoint, ejecuta una vez en tu BD:
#   ALTER TABLE estudiante ADD COLUMN foto LONGBLOB NULL;
#
# Llamada desde el frontend:
#   const form = new FormData();
#   form.append('foto', fileInput.files[0]);
#   fetch('/api/upload_foto/12345', { method: 'POST', body: form });
#
# NO pongas Content-Type manualmente; el navegador lo pone solo
# con el boundary correcto cuando usas FormData.
# ============================================================
@app.route('/api/upload_foto/<no_control>', methods=['POST'])
def upload_foto(no_control):
    # 1. Verificar que llegó el archivo
    if 'foto' not in request.files:
        return jsonify({"status": "error", "mensaje": "No se envió ningún archivo (campo 'foto')"}), 400

    archivo = request.files['foto']

    if archivo.filename == '':
        return jsonify({"status": "error", "mensaje": "El archivo está vacío"}), 400

    # 2. Validar que sea imagen (jpeg, png o webp)
    tipos_permitidos = {'image/jpeg', 'image/png', 'image/webp'}
    if archivo.mimetype not in tipos_permitidos:
        return jsonify({"status": "error", "mensaje": "Solo se permiten imágenes JPG, PNG o WEBP"}), 400

    # 3. Leer los bytes de la imagen
    datos_imagen = archivo.read()

    # 4. Guardar en la base de datos como LONGBLOB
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
# Úsalo donde quieras mostrar la foto:
#   <Image source={{ uri: 'https://tu-url/api/get_foto/12345' }} />
#   <img src="/api/get_foto/12345" />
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

            # Devolver la imagen directamente como respuesta HTTP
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
# ARRANQUE
# ============================================================
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    app.run(host='0.0.0.0', port=port)