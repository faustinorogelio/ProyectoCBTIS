from flask import Flask, render_template,jsonify,send_from_directory
from procesos.generarqr import *
from conexiones.conexion import obtener_conexion
from datetime import datetime
#from procesos.NoControlDelDB import Hora
#from procesos.textoprueba import texto
from flask_cors import CORS
import os

# Localizar la carpeta dist
base_dir = os.path.dirname(os.path.abspath(__file__))
# Si app.py está en logicapy/, subimos un nivel para ir a INTERFAZ/dist
dist_folder = os.path.abspath(os.path.join(base_dir, "..", "INTERFAZ", "dist"))

app = Flask(__name__, static_folder=dist_folder, static_url_path='')

CORS(app)  # Habilita CORS para todas las rutas



@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/login')
def login_page():
    return send_from_directory(app.static_folder, 'login.html')


@app.route('/<path:path>')
def send_static(path):
    return send_from_directory(os.path.join(app.static_folder, '_expo'), path)



@app.route('/api/login_alumno/<no_control>', methods=['GET'])
def login_alumno(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Solo hacemos el SELECT
            cursor.execute("SELECT nombre, ap_paterno, grupo FROM estudiante WHERE no_control = %s", (no_control,))
            alumno = cursor.fetchone()
            
            if alumno:
                return jsonify({
                    "n": alumno[0],
                    "ap": alumno[1],
                    "g": alumno[2],
                    "mensaje": "Sesión iniciada"
                }), 200
            return jsonify({"mensaje": "Alumno no encontrado"}), 404
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# El nombre dentro de < > debe coincidir con el argumento de la función
@app.route('/api/get_qr/<no_control>')
def manejar_qr(no_control):

    try:
        conexion = obtener_conexion()
        with conexion.cursor() as cursor:
            # Solo hacemos el SELECT
            cursor.execute("SELECT no_control FROM estudiante WHERE no_control = %s", (no_control,))
            id = cursor.fetchone()

            if id:
                return generar_qr(id[0])
            return(jsonify({"Mensaje": "Error"}))
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


@app.route('/api/login_maestro/<numero_Maestro>', methods=['GET', 'POST'])
def ingresarMaestro(numero_Maestro):

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT nombre,ap_paterno,ap_materno FROM maestros WHERE no_maestro= %s", (numero_Maestro,))
            maestro = cursor.fetchone()
            if maestro is not None:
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




@app.route('/api/asistencia/<no_control>', methods=['GET', 'POST'])
def registrar_asistencia(no_control):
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

if __name__ == "__main__":
    
    port = int(os.environ.get("PORT", 8080))
    app.run(host='0.0.0.0', port=port)