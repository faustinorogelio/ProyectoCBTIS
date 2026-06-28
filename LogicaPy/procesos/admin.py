from conexiones.conexion import obtener_conexion
from flask import Blueprint, jsonify, request

from procesos.blueprint import *




#Para que el admin pueda subir foto de perfil en el formulario de agregar y modificar
# ============================================================
# FOTO DE PERFIL — SUBIR (admin)
# ============================================================
@api_bp.route('/api/upload_foto/<no_control>', methods=['POST'])
def upload_foto(no_control):
    print(request.files) # <--- AGREGA ESTO para ver los logs en Railway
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
# ACME: ALUMNOS (ENDPOINT ÚNICO PARA LISTAR Y AGREGAR)
# ============================================================
@api_bp.route('/api/admin/alumnos', methods=['GET', 'POST'])
def gestionar_alumnos():
    conexion = obtener_conexion()
    if not conexion:
        return jsonify({"status": "error", "mensaje": "Error de conexión a BD"}), 500
        
    try:
        with conexion.cursor() as cursor:
            # --- SI EL FRONTEND PIDE LOS GRUPOS PARA EL SELECTOR ---
            if request.method == 'GET':
                cursor.execute("SELECT id_grupo, grupo FROM grupo ORDER BY grupo ASC")
                filas = cursor.fetchall()
                resultado = [{"id_grupo": f[0], "grupo": f[1]} for f in filas]
                return jsonify(resultado), 200

            # --- SI EL FRONTEND ENVÍA EL FORMULARIO PARA REGISTRAR ---
            elif request.method == 'POST':
                datos = request.json
                sql = """INSERT INTO estudiante (no_control, nombre, ap_paterno, ap_materno, id_grupo, contrasena) 
                         VALUES (%s, %s, %s, %s, %s, %s)"""
                cursor.execute(sql, (
                    datos.get('no_control'),
                    datos.get('nombre'),
                    datos.get('ap_paterno'),
                    datos.get('ap_materno'),
                    datos.get('id_grupo'),
                    '12345'  # Contraseña temporal inicial
                ))
                nuevo_id = cursor.lastrowid
                conexion.commit()
                
                return jsonify({
                    "status": "ok", 
                    "id_para_huella": nuevo_id,
                    "mensaje": f"Alumno registrado con ID de huella: {nuevo_id}"
                }), 201
                
    except Exception as e:
        print(f"Error en /api/admin/alumnos: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# MODIFICAR ALUMNO

@api_bp.route('/api/admin/alumnos/<no_control>', methods=['PUT'])
def modificar_alumno(no_control):
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """UPDATE estudiante SET nombre=%s, ap_paterno=%s, ap_materno=%s, id_grupo=%s 
                     WHERE no_control=%s"""
            cursor.execute(sql, (datos['nombre'], datos['ap_paterno'], datos['ap_materno'], datos['id_grupo'], no_control))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Alumno actualizado"}), 200
    finally:
        conexion.close()

# ELIMINAR (E) alumno

@api_bp.route('/api/admin/alumnos/<no_control>', methods=['DELETE'])
def eliminar_alumno(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("DELETE FROM estudiante WHERE no_control = %s", (no_control,))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Alumno eliminado"}), 200
    finally:
        conexion.close()



# ============================================================
# ACME: GRUPOS
# ============================================================

#Agregar grupos
@api_bp.route('/api/admin/grupos', methods=['POST'])
def agregar_grupo():
    datos = request.json
    if not datos.get('grupo'):
        return jsonify({"status": "error", "mensaje": "El nombre del grupo es obligatorio"}), 400
        
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = "INSERT INTO grupo (grupo, aula, especialidad) VALUES (%s, %s, %s)"
            cursor.execute(sql, (datos.get('grupo'), datos.get('aula'), datos.get('especialidad')))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Grupo creado exitosamente"}), 201
    except Exception as e:
        # Esto atrapará si el grupo ya existe (si tienes un UNIQUE en la BD)
        return jsonify({"status": "error", "mensaje": "Error en la BD: " + str(e)}), 500
    finally:
        conexion.close()

# 3. MODIFICAR grupo

@api_bp.route('/api/admin/grupos/<int:id_grupo>', methods=['GET'])
def obtener_grupo(id_grupo):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Consultamos los detalles del grupo específico
            sql = "SELECT id_grupo, grupo, aula, especialidad FROM grupo WHERE id_grupo = %s"
            cursor.execute(sql, (id_grupo,))
            resultado = cursor.fetchone()
            
            if resultado:
                # Mapeamos a un diccionario para que React Native reciba las llaves correctas
                datos_grupo = {
                    "id_grupo": resultado[0],
                    "grupo": resultado[1],
                    "aula": resultado[2],
                    "especialidad": resultado[3]
                }
                # Tu frontend maneja "data.datos || data", así que envolverlo en "datos" es ideal y seguro
                return jsonify({"status": "ok", "datos": datos_grupo}), 200
            else:
                return jsonify({"status": "error", "mensaje": "Grupo no encontrado"}), 404
                
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

@api_bp.route('/api/admin/grupos/<int:id_grupo>', methods=['PUT'])
def modificar_grupo(id_grupo):
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """UPDATE grupo 
                     SET grupo = %s, aula = %s, especialidad = %s 
                     WHERE id_grupo = %s"""
            cursor.execute(sql, (
                datos.get('grupo'),
                datos.get('aula'),
                datos.get('especialidad'),
                id_grupo
            ))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Grupo actualizado correctamente"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# 4. ELIMINAR (E) grupo
@api_bp.route('/api/admin/grupos/<int:id_grupo>', methods=['DELETE'])
def eliminar_grupo(id_grupo):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Opcional: Verificar si hay alumnos antes de borrar
            cursor.execute("SELECT COUNT(*) FROM estudiante WHERE id_grupo = %s", (id_grupo,))
            cantidad = cursor.fetchone()[0]
            
            if cantidad > 0:
                return jsonify({
                    "status": "error", 
                    "mensaje": f"No se puede eliminar: hay {cantidad} alumnos inscritos en este grupo."
                }), 400

            cursor.execute("DELETE FROM grupo WHERE id_grupo = %s", (id_grupo,))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Grupo eliminado"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# ACME: MAESTROS
# ============================================================

# 1. AGREGAR (A) maestro
@api_bp.route('/api/admin/maestros', methods=['POST'])
def agregar_maestro():
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # maestro_id es la PK (Auto_increment)
            # no_maestro es el número de nómina o control del docente
            sql = """INSERT INTO maestros (nombre, ap_paterno, ap_materno, contrasena, no_maestro, esAdmin) 
                     VALUES (%s, %s, %s, %s, %s, %s)"""
            cursor.execute(sql, (
                datos.get('nombre'),
                datos.get('ap_paterno'),
                datos.get('ap_materno'),
                "12345",
                datos.get('no_maestro'),
                datos.get('esAdmin', 0) # 0 por defecto (no admin)
            ))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Maestro registrado correctamente"}), 201
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# 🔍 OBTENER ALUMNO (GET) - Requerido para la búsqueda antes de modificar
@api_bp.route('/api/admin/alumnos/<no_control>', methods=['GET'])
def obtener_alumno(no_control):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Usamos la tabla 'estudiante' tal como la tienes en el PUT
            sql = "SELECT no_control, nombre, ap_paterno, ap_materno, id_grupo FROM estudiante WHERE no_control = %s"
            cursor.execute(sql, (no_control,))
            resultado = cursor.fetchone()
            
            if resultado:
                datos_alumno = {
                    "no_control": resultado[0],
                    "nombre": resultado[1],
                    "ap_paterno": resultado[2],
                    "ap_materno": resultado[3],
                    "id_grupo": resultado[4]
                }
                return jsonify({"status": "ok", "datos": datos_alumno}), 200
            else:
                return jsonify({"status": "error", "mensaje": "Alumno no encontrado"}), 404
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()



# 🔍 OBTENER MAESTRO (GET) - Requerido para la búsqueda antes de modificar
@api_bp.route('/api/admin/maestros/<no_maestro>', methods=['GET'])
def obtener_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Usamos la tabla 'maestros' tal como la tienes en el PUT
            sql = "SELECT no_maestro, nombre, ap_paterno, ap_materno, esAdmin FROM maestros WHERE no_maestro = %s"
            cursor.execute(sql, (no_maestro,))
            resultado = cursor.fetchone()
            
            if resultado:
                datos_maestro = {
                    "no_maestro": resultado[0],
                    "nombre": resultado[1],
                    "ap_paterno": resultado[2],
                    "ap_materno": resultado[3],
                    "esAdmin": resultado[4]
                }
                return jsonify({"status": "ok", "datos": datos_maestro}), 200
            else:
                return jsonify({"status": "error", "mensaje": "Docente no encontrado"}), 404
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# MODIFICAR MAESTRO (M) 
@api_bp.route('/api/admin/maestros/<no_maestro>', methods=['PUT'])
def modificar_maestro(no_maestro):
    datos = request.json
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Quitamos el maestro_id de la clausula WHERE y usamos no_maestro
            sql = """UPDATE maestros 
                     SET nombre=%s, ap_paterno=%s, ap_materno=%s, esAdmin=%s 
                     WHERE no_maestro=%s"""
            cursor.execute(sql, (
                datos.get('nombre'),
                datos.get('ap_paterno'),
                datos.get('ap_materno'),
                datos.get('esAdmin'),
                no_maestro # Usamos el parámetro de la URL
            ))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Datos del docente actualizados"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()

# ELIMINAR MAESTRO (E) 
@api_bp.route('/api/admin/maestros/<no_maestro>', methods=['DELETE'])
def eliminar_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Primero necesitamos el ID interno para checar las clases
            cursor.execute("SELECT maestro_id FROM maestros WHERE no_maestro = %s", (no_maestro,))
            fila = cursor.fetchone()
            if not fila:
                return jsonify({"status": "error", "mensaje": "Maestro no encontrado"}), 404
            
            maestro_id = fila[0]

            cursor.execute("SELECT COUNT(*) FROM clases WHERE maestro_id = %s", (maestro_id,))
            clases_asignadas = cursor.fetchone()[0]

            if clases_asignadas > 0:
                return jsonify({
                    "status": "error", 
                    "mensaje": f"No se puede eliminar: tiene {clases_asignadas} clases asignadas."
                }), 400

            cursor.execute("DELETE FROM maestros WHERE no_maestro = %s", (no_maestro,))
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Maestro eliminado del sistema"}), 200
    finally:
        conexion.close()






