from flask import Flask, render_template
from procesos.generarqr import *
from conexiones.conexion import obtener_conexion
from datetime import datetime
from procesos.NoControlDelDB import Hora
from procesos.textoprueba import texto
from procesos.ip import *
from flask_cors import CORS

ip = get_local_ip()
app = Flask(__name__)
CORS(app)  # Habilita CORS para todas las rutas




@app.route('/ver_qr/<control>') # <--- Asegúrate de que tenga los < >



def ver_qr(control,ipS = ip):
    # Aquí puedes usar tu IP local o 'localhost:5000' para pruebas
    
    
    qr_buffer = generar_qr(control, ipS)
    
    return send_file(qr_buffer, mimetype='image/png')



@app.route('/registrar/<id_alumno>')
def registrar_asistencia(id_alumno=1):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT estudiante_id, nombre FROM estudiante WHERE no_control = %s", (id_alumno,))
            alumno = cursor.fetchone()
            
            if alumno:
                sql_insert = "INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente) VALUES (%s, 1, %s, 1)"
                cursor.execute(sql_insert, (alumno[0], datetime.now()))
                conexion.commit()

                nombre_archivo = texto(Hora(id_alumno))
                ahora = datetime.now()
                ahora_formateada = datetime.now().strftime('%d/%m/%Y %H:%M')
                return f"<h1>Asistencia registrada: {alumno[1]}</h1><p>Hora: {ahora_formateada}</p>"
            else:
                return "<h1>Error: Alumno no encontrado</h1>", 404
    finally:
        conexion.close()

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=5000, debug=True)
