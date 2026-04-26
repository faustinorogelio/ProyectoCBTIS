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
                    "mensaje": "Contraseña incorrecta"
                }), 401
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
            cursor.execute(
        """
            SELECT 
                e.estudiante_id, e.no_control, e.nombre, e.ap_paterno, e.ap_materno, 
                g.grupo, g.aula, g.especialidad, 
                e.contrasena, e.enLaEscuela
            FROM estudiante e
            INNER JOIN grupo g ON e.id_grupo = g.id_grupo
            WHERE e.no_control = %s
        """     , (no_control,))
            
            alumno = cursor.fetchone()
            
            if alumno:
                if alumno[8] == password_ingresada:
                    return jsonify({
                        "id": alumno[0],
                        "no_control": alumno[1],
                        "nombre": alumno[2], 
                        "ap_paterno": alumno[3], 
                        "ap_materno": alumno[4],
                        "grupo": alumno[5],       # Viene de la tabla grupo
                        "aula": alumno[6],        # Viene de la tabla grupo
                        "especialidad": alumno[7], # Viene de la tabla grupo
                        "enLaEscuela": alumno[9]
                    }), 200
                
                else:
                    return jsonify({
                        "status":"error",
                        "mensaje": "Contraseña incorrecta"
                        
                    }), 401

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
            # Traemos las columnas tal cual, sin DATE_FORMAT de SQL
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
                # reg[1] es hora_entrada (objeto datetime)
                # reg[2] es hora_salida (objeto datetime o None)
                
                fecha_str = reg[1].strftime('%d/%m/%Y') if reg[1] else "--/--/--"
                entrada_str = reg[1].strftime('%H:%M') if reg[1] else "--:--"
                salida_str = reg[2].strftime('%H:%M') if reg[2] else "--:--"

                historial.append({
                    "id": reg[0],
                    "fecha": fecha_str,
                    "entrada": entrada_str,
                    "salida": salida_str
                })

            return jsonify(historial), 200

    except Exception as e:
        print(f"Error detectado: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

if __name__ == "__main__":
    
    port = int(os.environ.get("PORT", 8080))
    app.run(host='0.0.0.0', port=port)
    

    # --- NUEVAS RUTAS PARA GESTIÓN DE CALIFICACIONES (MAESTRO) ---

@app.route('/api/maestro/calificaciones/<no_maestro>', methods=['GET'])
def obtener_alumnos_maestro(no_maestro):
    conexion = obtener_conexion()
    if conexion is None:
        return jsonify([]), 500 # Si la BD falla, manda lista vacía para no romper el .map

    try:
        with conexion.cursor() as cursor:
            # Tu SQL está bien, pero vamos a asegurar los parámetros
            sql_query = """
                SELECT 
                    e.no_control, e.nombre, e.ap_pat, 
                    MAX(CASE WHEN c.parcial = 1 THEN c.nota END) as p1,
                    MAX(CASE WHEN c.parcial = 2 THEN c.nota END) as p2,
                    MAX(CASE WHEN c.parcial = 3 THEN c.nota END) as p3
                FROM estudiante e
                JOIN calificaciones c ON e.estudiante_id = c.estudiante_id
                JOIN clases cl ON c.clase_id = cl.clase_id
                WHERE cl.no_maestro = %s
                GROUP BY e.no_control, e.nombre, e.ap_pat
                ORDER BY e.ap_pat ASC
            """
            cursor.execute(sql_query, (no_maestro,))
            resultados = cursor.fetchall()

            lista_alumnos = []
            for r in resultados:
                lista_alumnos.append({
                    "no_control": r[0],
                    "nombre": f"{r[2]} {r[1]}",
                    "p1": float(r[3]) if r[3] is not None else 0.0,
                    "p2": float(r[4]) if r[4] is not None else 0.0,
                    "p3": float(r[5]) if r[5] is not None else 0.0
                })

            return jsonify(lista_alumnos), 200

    except Exception as e:
        print(f"Error en calificaciones maestro: {e}")
        # IMPORTANTE: Devolver lista vacía o manejar el error para que el frontend no truene
        return jsonify([]), 500 
    finally:
        if conexion:
            conexion.close()


@app.route('/api/maestro/actualizar_nota', methods=['POST'])
def actualizar_nota():
    """Recibe los cambios de la App y actualiza la BD."""
    datos = request.json
    no_control = datos.get('no_control')
    
    # Mapeo de parciales a sus nuevas notas
    notas_nuevas = {
        1: datos.get('p1'),
        2: datos.get('p2'),
        3: datos.get('p3')
    }

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # 1. Obtenemos el ID interno del estudiante
            cursor.execute("SELECT estudiante_id FROM estudiante WHERE no_control = %s", (no_control,))
            resultado = cursor.fetchone()
            
            if not resultado:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404
            
            est_id = resultado[0]

            # 2. Actualizamos cada parcial. 
            # Nota: Esto asume que el registro ya existe en la tabla calificaciones.
            for parcial, nota in notas_nuevas.items():
                if nota is not None:
                    sql_update = """
                        UPDATE calificaciones 
                        SET nota = %s 
                        WHERE estudiante_id = %s AND parcial = %s
                    """
                    cursor.execute(sql_update, (nota, est_id, parcial))
            
            conexion.commit()
            return jsonify({"status": "success", "mensaje": "Calificaciones guardadas"}), 200

    except Exception as e:
        print(f"Error al actualizar: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# --- NUEVA RUTA PARA QUE EL ALUMNO VEA SU BOLETA ---

@app.route('/api/boleta/<no_control>', methods=['GET'])
def obtener_boleta_alumno(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """
                SELECT cl.nombre_clase, c.parcial, c.nota 
                FROM calificaciones c
                JOIN estudiante e ON c.estudiante_id = e.estudiante_id
                JOIN clases cl ON c.clase_id = cl.clase_id
                WHERE e.no_control = %s
                ORDER BY cl.nombre_clase, c.parcial
            """
            cursor.execute(sql, (no_control,))
            rows = cursor.fetchall()
            
            boleta = [{"materia": r[0], "parcial": r[1], "nota": float(r[2])} for r in rows]
            return jsonify(boleta), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conexion.close()