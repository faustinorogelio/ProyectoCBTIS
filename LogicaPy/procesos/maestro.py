from conexiones.conexion import obtener_conexion
from flask import  Blueprint, jsonify,  request
from datetime import datetime
from procesos.blueprint import *



#Para que el maestro inicie sesion
# ============================================================
# LOGIN MAESTRO
# ============================================================
@api_bp.route('/api/login_maestro', methods=['POST'])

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
 

#Para que el maestro pueda actualizar calificaciones
# ============================================================
# CALIFICACIONES — ACTUALIZAR (maestro)
# ============================================================
@api_bp.route('/api/maestro/actualizar_nota', methods=['POST'])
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
 
#Para que el maestro pueda actualizar calificaciones de sus alumnos
# ============================================================
# CALIFICACIONES — OBTENER (maestro)
# ============================================================
@api_bp.route('/api/maestro/calificaciones/<no_maestro>', methods=['GET'])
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
 
 

#Para que el maestro pueda ver su horario
# ============================================================
# HORARIO MAESTRO – OBTENER
# ============================================================
# Devuelve todas las clases asignadas al maestro.
# Hace JOIN con grupo para obtener el nombre del grupo.
# Usa JSON_UNQUOTE porque Horario y Dias son columnas JSON.
#
# Respuesta: [ { clase_id, materia, grupo, horario, dias } ]
# ============================================================
@api_bp.route('/api/maestro/horario/<no_maestro>', methods=['GET'])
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


#Para que el maestro/admin pueda actualizar/cancelar sus clases, importante para el QR
# ============================================================
# HORARIO MAESTRO – ACTUALIZAR
# ============================================================
# Permite al maestro editar el Horario y los Dias de una
# clase específica (identificada por clase_id).
# Solo puede editar sus propias clases (verifica maestro_id).
#
# Body JSON esperado: { "horario": "07:00–09:00", "dias": "Lun–Mié" }
# ============================================================
@api_bp.route('/api/maestro/horario/<no_maestro>/<int:clase_id>', methods=['PUT'])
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

#Para que el maestro pueda saber las asistencias de hoy
# ============================================================
# ASISTENCIAS  — MAESTRO
# ============================================================


@api_bp.route('/api/maestro/asistencias_hoy/<no_maestro>', methods=['GET'])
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


#para que el maestro pueda pasar lista de manera manual
# ============================================================
# PASAR LISTA MANUAL — MAESTRO
# ============================================================
@api_bp.route('/api/maestro/pasar_lista', methods=['POST'])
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


#PErmite que el maestro pueda cambiar su contraseña en configuracion
 
 # ============================================================
# CAMBIAR CONTRASEÑA — MAESTRO
# ============================================================
@api_bp.route('/api/maestro/cambiar_contrasena', methods=['PUT'])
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
# GRUPOS Y ALUMNOS DE UN MAESTRO — OBTENER (Sin duplicados)
# ============================================================
@api_bp.route('/api/maestro/grupos/<int:maestro_id>', methods=['GET'])
def obtener_grupos_maestro(maestro_id):
    conexion = obtener_conexion()
    if not conexion:
        return jsonify({"status": "error", "mensaje": "Error de conexión a BD"}), 500

    try:
        with conexion.cursor() as cursor:
            # Usamos DISTINCT para evitar que el alumno se repita si el maestro le da varias materias
            sql = """
                SELECT DISTINCT
                    g.id_grupo,
                    g.grupo AS grupo_nombre,
                    g.aula,
                    e.no_control,
                    e.nombre AS alumno_nombre,
                    e.ap_paterno,
                    e.ap_materno,
                    g.especialidad
                FROM clases c
                INNER JOIN grupo g ON c.id_grupo = g.id_grupo
                INNER JOIN estudiante e ON e.id_grupo = g.id_grupo
                WHERE c.maestro_id = %s
                ORDER BY g.grupo ASC, e.ap_paterno ASC, e.ap_materno ASC
            """
            cursor.execute(sql, (maestro_id,))
            filas = cursor.fetchall()

            grupos_dict = {}
            for r in filas:
                id_grupo     = r[0]
                grupo_nombre = r[1]
                aula         = r[2]
                no_control   = r[3]
                al_nombre    = r[4]
                ap_paterno   = r[5]
                ap_materno   = r[6]
                especialidad = r[7]

                if id_grupo not in grupos_dict:
                    grupos_dict[id_grupo] = {
                        "grupo_id": id_grupo,
                        "grupo_nombre": grupo_nombre,
                        "aula": aula,
                        "alumnos": []
                    }

                grupos_dict[id_grupo]["alumnos"].append({
                    "no_control": no_control,
                    "nombre": al_nombre,
                    "ap_paterno": ap_paterno,
                    "ap_materno": ap_materno,
                    "especialidad": especialidad
                })

            resultado = list(grupos_dict.values())
            return jsonify(resultado), 200

    except Exception as e:
        print(f"Error en /api/maestro/grupos: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()