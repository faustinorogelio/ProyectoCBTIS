from flask import Flask, render_template
from conexiones.conexion import obtener_conexion
from datetime import datetime
from procesos.NoControlDelDB import Hora
from procesos.textoprueba import texto
app = Flask(__name__)

@app.route('/registrar/<id_alumno>')

def registrar_asistencia(id_alumno=1):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT estudiante_id, nombre FROM estudiante WHERE no_control = %s", (id_alumno,))
            alumno = cursor.fetchone()
            
            if alumno:
                sql_insert = "INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente) VALUES (%s, 1, %s, 1)"
                cursor.execute(sql_insert, (alumno['estudiante_id'], datetime.now()))
                conexion.commit()

                nombre_archivo = texto(Hora(id_alumno))
                return f"<h1>Asistencia registrada: {alumno['nombre']}</h1><p>Hora: {datetime.now()}</p>"
            else:
                return "<h1>Error: Alumno no encontrado</h1>", 404
    finally:
        conexion.close()

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=5000, debug=True)
