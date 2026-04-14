from flask import Flask, render_template,jsonify
from procesos.generarqr import *
from conexiones.conexion import obtener_conexion
from datetime import datetime
#from procesos.NoControlDelDB import Hora
#from procesos.textoprueba import texto
from procesos.ip import *
from flask_cors import CORS


ip = get_local_ip()
app = Flask(__name__)
CORS(app)  # Habilita CORS para todas las rutas




@app.route('/ver_qr/<control>') 



def ver_qr(control,ipS = ip):

    
    
    qr_buffer = generar_qr(control, ipS)
    
    return send_file(qr_buffer, mimetype='image/png')



@app.route('/api/asistencia/<id_alumno>', methods=['GET', 'POST'])
def registrar_asistencia(id_alumno):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Buscamos al alumno
            cursor.execute("SELECT estudiante_id, nombre FROM estudiante WHERE no_control = %s", (id_alumno,))
            alumno = cursor.fetchone()
            
            if alumno is not None:
                estudiante_db_id = alumno[0] 
                nombre_alumno = alumno[1]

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
    app.run(host='0.0.0.0', port=5000, debug=True)
