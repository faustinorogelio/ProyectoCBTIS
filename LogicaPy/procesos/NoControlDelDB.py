#Codigo para sacar el numero del control del alumno de la base de datis
from conexiones.conexion import obtener_conexion

def ejecutar_sistema(id_alumno):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = "SELECT no_control,nombre,ap_paterno FROM estudiante WHERE estudiante_id = %s"
            cursor.execute(sql, (id_alumno,))
            return cursor.fetchone()
    finally:
        conexion.close()


def Hora(id_alumno):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = sql = """
    SELECT e.no_control, e.nombre, e.ap_paterno, a.fecha 
    FROM estudiante e
    INNER JOIN asistencia_clase a ON e.estudiante_id = a.estudiante_id
    WHERE e.estudiante_id = %s
"""
            cursor.execute(sql, (id_alumno,))
            return cursor.fetchone()
    finally:
        conexion.close()
 
