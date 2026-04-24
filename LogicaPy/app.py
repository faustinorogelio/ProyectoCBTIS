from flask import Flask, render_template,jsonify,send_from_directory, request
from procesos.generarqr import *
from conexiones.conexion import obtener_conexion
from datetime import datetime
from flask_cors import CORS
import os
from functools import wraps 
# Localizar la carpeta dist
base_dir = os.path.dirname(os.path.abspath(__file__))
# Si app.py está en logicapy/, subimos un nivel para ir a INTERFAZ/dist
dist_folder = os.path.abspath(os.path.join(base_dir, "..", "INTERFAZ", "dist"))

app = Flask(__name__, static_folder=dist_folder, static_url_path='')

CORS(app)  # Habilita CORS para todas las rutas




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




@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/login')
def login_page():
    return send_from_directory(app.static_folder, 'login.html')


@app.route('/<path:path>')
def send_static(path):
    return send_from_directory(os.path.join(app.static_folder, '_expo'), path)





# El nombre dentro de < > debe coincidir con el argumento de la función
@app.route('/api/get_qr/<no_control>/<aleatorio>')
def manejar_qr(no_control,aleatorio):

    try:
        conexion = obtener_conexion()
        with conexion.cursor() as cursor:
            # Solo hacemos el SELECT
            cursor.execute("SELECT no_control FROM estudiante WHERE no_control = %s", (no_control,))
            id = cursor.fetchone()

            if id:
                return generar_qr(id[0],aleatorio)
            return(jsonify({"Mensaje": "Error"}))
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

#Login Alumno
@app.route('/api/login_maestro/', methods=['POST'])
def ingresarMaestro():
    datos = request.json
    numero_Maestro = datos.get("id")
    password_ingresada = datos.get('password')

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT nombre,ap_paterno,ap_materno,contrasena FROM maestros WHERE no_maestro= %s", (numero_Maestro,))
            maestro = cursor.fetchone()
            if maestro is not None:
                if maestro[3] == password_ingresada:

                    return jsonify({
                        "nombreProfesor": maestro[0],
                        "ap_pat":maestro[1],
                        "ap_mat":maestro[2],
                        "mensaje": "Profesor encontrado"
                    }),200
            else:
                return jsonify({
                    "status": "error",
                    "mensaje": "Profesor no encontrado"
                }), 404
            
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


#Login alumno
@app.route('/api/login_alumno/', methods=['POST'])
def login_alumno():
    datos = request.json
    no_control = datos.get("id")
    password_ingresada = datos.get("password")
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Buscamos si el alumno existe en la tabla que ya tienes
            cursor.execute("SELECT * FROM estudiante WHERE no_control = %s", (no_control,))
            alumno = cursor.fetchone()
            
            if alumno:
                if alumno[8] == password_ingresada:
                # Si existe, mandamos sus datos para que el frontend los use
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
                return jsonify({
                    "status": "error", 
                    "mensaje": "Número de control no registrado"
                }), 404
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()




@app.route('/api/asistencia/<no_control>/<aleatorio>', methods=['GET', 'POST'])
def registrar_asistencia(no_control,aleatorio):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Buscamos al alumno
            cursor.execute("SELECT estudiante_id, nombre FROM estudiante WHERE no_control = %s", (no_control,))
            alumno = cursor.fetchone()
            
            if alumno is not None:
                estudiante_db_id = alumno[0] 


                # Usamos las variables en el INSERT
                sql_insert = "INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente) VALUES (%s, 1, %s, 1)"
                ahora = datetime.now()
                cursor.execute(sql_insert, (estudiante_db_id, ahora))
                conexion.commit()

                # 3. Respuesta en formato JSON para la App
                return jsonify({
                    "alumno": alumno[1],
                    "hora": ahora.strftime('%d/%m/%Y %H:%M'),
                    "mensaje": "Asistencia registrada correctamente"
                }), 200
            else:
                return jsonify({
                    "status": "error",
                    "mensaje": "Alumno no encontrado"
                }), 404
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


@app.route('/api/historial/<no_control>', methods=['GET'])
def obtener_historial(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Seleccionamos el par entrada/salida basándonos en tu estructura de 4 campos
            sql_query = """
                SELECT 
                    h.entrada_id, 
                    DATE_FORMAT(h.hora_entrada, '%%d/%%m/%%Y') as fecha, 
                    DATE_FORMAT(h.hora_entrada, '%%H:%%i') as entrada,
                    DATE_FORMAT(h.hora_salida, '%%H:%%i') as salida
                FROM asistencia_huella h
                INNER JOIN estudiante e ON h.estudiante_id = e.estudiante_id
                WHERE e.no_control = %s 
                ORDER BY h.hora_entrada DESC
            """
            cursor.execute(sql_query, (no_control,))
            registros = cursor.fetchall()
            if registros is None:
                return jsonify([]), 200 # Retorna lista vacía en lugar de error
            historial = []
            for reg in registros:
                # Si la hora_salida es NULL en la DB, enviamos "--:--"
                salida_valor = reg[3] if reg[3] else "--:--"
                
                historial.append({
                    "id": reg[0],
                    "fecha": reg[1],
                    "entrada": reg[2],
                    "salida": salida_valor
                })

            return jsonify(historial), 200

    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


if __name__ == "__main__":
    
    port = int(os.environ.get("PORT", 8080))
    app.run(host='0.0.0.0', port=port)