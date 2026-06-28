from conexiones.conexion import obtener_conexion
from flask import Blueprint, jsonify, request, send_file
from datetime import datetime
from procesos.blueprint import *
from apscheduler.schedulers.background import BackgroundScheduler
import io
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
import random
import string


DIAS_MAP = {
    0: 'Lun', 1: 'Mar', 2: 'Mié', 3: 'Jue', 4: 'Vie', 5: 'Sáb', 6: 'Dom'
}

# ============================================================
# JOB AUTOMÁTICO DE AUSENTES (usa clase_sesion)
# ============================================================
def registrar_ausentes_automatico():
    ahora       = datetime.now()
    hoy         = ahora.date()
    hora_actual = ahora.strftime('%H:%M')
    dia_hoy     = DIAS_MAP.get(ahora.weekday(), '')

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("""
                SELECT cs.clase_id, cl.id_grupo, cs.hora_fin
                FROM clase_sesion cs
                JOIN clases cl ON cs.clase_id = cl.clase_id
                WHERE cs.dia = %s AND cs.hora_fin <= %s
            """, (dia_hoy, hora_actual))
            sesiones = cursor.fetchall()

            for clase_id, id_grupo, hora_fin in sesiones:
                cursor.execute(
                    "SELECT estudiante_id FROM estudiante WHERE id_grupo = %s", (id_grupo,)
                )
                alumnos = cursor.fetchall()
                for (estudiante_id,) in alumnos:
                    cursor.execute("""
                        SELECT asistencia_id FROM asistencia_clase
                        WHERE estudiante_id = %s AND clase_id = %s AND DATE(fecha) = %s
                    """, (estudiante_id, clase_id, hoy))
                    if not cursor.fetchone():
                        cursor.execute("""
                            INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente)
                            VALUES (%s, %s, %s, 0)
                        """, (estudiante_id, clase_id, ahora))
            conexion.commit()
    except Exception as e:
        print(f"Error en job ausentes: {e}")
    finally:
        conexion.close()

_scheduler = BackgroundScheduler()
_scheduler.add_job(registrar_ausentes_automatico, 'interval', minutes=1)
_scheduler.start()


# ============================================================
# GRUPOS + CALIFICACIONES — MAESTRO
# ============================================================
# ============================================================
# GRUPOS + CALIFICACIONES — MAESTRO (CON PUENTE CORRECTO)
# ============================================================
@api_bp.route('/api/maestro/grupos/<int:maestro_id>', methods=['GET'])
def obtener_grupos_maestro(maestro_id):
    conexion = obtener_conexion()
    if not conexion:
        return jsonify({"status": "error", "mensaje": "Error de conexión a BD"}), 500

    try:
        with conexion.cursor() as cursor:
            # Hacemos el puente uniendo clases con maestros a través de no_maestro o maestro_id
            sql = """
                SELECT
                    c.clase_id,
                    c.materia,
                    COALESCE((
                        SELECT GROUP_CONCAT(
                            CONCAT(cs.dia, ' ', DATE_FORMAT(cs.hora_inicio, '%H:%i'), '-', DATE_FORMAT(cs.hora_fin, '%H:%i'))
                            SEPARATOR ' | '
                        )
                        FROM clase_sesion cs WHERE cs.clase_id = c.clase_id
                    ), 'SinHorario 00:00-00:00') AS horario_completo,
                    g.id_grupo,
                    g.grupo AS grupo_nombre,
                    g.aula,
                    e.no_control,
                    e.nombre AS alumno_nombre,
                    e.ap_paterno,
                    e.ap_materno,
                    g.especialidad,
                    COALESCE(cal.primer_parcial,  0.0) AS p1,
                    COALESCE(cal.segundo_parcial, 0.0) AS p2,
                    COALESCE(cal.tercer_parcial,  0.0) AS p3,
                    cal.calificaciones_id,
                    e.estudiante_id
                FROM clases c
                INNER JOIN maestros m ON c.maestro_id = m.no_maestro OR c.maestro_id = m.maestro_id
                INNER JOIN grupo g ON c.id_grupo = g.id_grupo
                INNER JOIN estudiante e ON e.id_grupo = g.id_grupo
                LEFT JOIN calificaciones cal
                    ON cal.estudiante_id = e.estudiante_id
                    AND cal.clase_id = c.clase_id
                WHERE m.no_maestro = %s OR m.maestro_id = %s
                ORDER BY c.clase_id ASC, e.ap_paterno ASC, e.ap_materno ASC
            """
            # Pasamos el parámetro dos veces para cubrir ambas condiciones del WHERE
            cursor.execute(sql, (maestro_id, maestro_id))
            filas = cursor.fetchall()

            clases_dict = {}
            for r in filas:
                clase_id      = r[0]
                materia       = r[1] or "Sin materia"
                horario_raw   = r[2] or "SinHorario 00:00-00:00"
                id_grupo      = r[3]
                grupo_nombre  = r[4]
                aula          = r[5]
                no_control    = r[6]
                al_nombre     = r[7]
                ap_paterno    = r[8]
                ap_materno    = r[9]
                especialidad  = r[10]
                p1            = float(r[11])
                p2            = float(r[12])
                p3            = float(r[13])
                calif_id      = r[14]
                estudiante_id = r[15]

                if clase_id not in clases_dict:
                    lista_dias = []
                    lista_horas = []
                    
                    # Separamos por bloques si hay más de una sesión (" | ")
                    bloques = horario_raw.split(' | ') if horario_raw else []
                    
                    for b in bloques:
                        # Limpiamos espacios y separamos el día del rango de horas
                        partes = b.strip().split(' ')
                        if len(partes) >= 2:
                            dia_semana = partes[0]
                            rango_hora = partes[1]
                            
                            if dia_semana not in lista_dias:
                                lista_dias.append(dia_semana)
                            if rango_hora not in lista_horas:
                                lista_horas.append(rango_hora)
                    
                    # Si la clase no tiene sesiones asignadas o falló el formato
                    if not lista_dias or "SinHorario" in lista_dias:
                        dias_finales = "Pendiente"
                        horas_finales = "Horario no asignado"
                    else:
                        # Si es un solo día (Clase 1), quedará "Lun" y "07:00-08:00"
                        # Si son varios días, se unen limpiamente con comas y barras
                        dias_finales = ", ".join(lista_dias)
                        horas_finales = " | ".join(lista_horas)

                    clases_dict[clase_id] = {
                        "clase_id":     clase_id,
                        "materia":      materia,
                        "horario":      horas_finales,
                        "dias":         dias_finales,
                        "grupo_id":     id_grupo,
                        "grupo_nombre": grupo_nombre,
                        "aula":         aula,
                        "alumnos":      []
                    }

                if not any(al["no_control"] == no_control for al in clases_dict[clase_id]["alumnos"]):
                    clases_dict[clase_id]["alumnos"].append({
                        "estudiante_id":   estudiante_id,
                        "no_control":      no_control,
                        "nombre":          f"{ap_paterno} {ap_materno}, {al_nombre}",
                        "especialidad":    especialidad,
                        "p1":              str(p1),
                        "p2":              str(p2),
                        "p3":              str(p3),
                        "calificaciones_id": calif_id
                    })

            return jsonify(list(clases_dict.values())), 200

    except Exception as e:
        print(f"Error en /api/maestro/grupos: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()
# ============================================================
# LOGIN MAESTRO
# ============================================================
@api_bp.route('/api/login_maestro', methods=['POST'])
def ingresarMaestro():
    datos              = request.json
    numero_Maestro     = datos.get("id")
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
                        "ap_pat":  maestro[1],
                        "ap_mat":  maestro[2],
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


# ============================================================
# CALIFICACIONES — ACTUALIZAR (maestro)
# ============================================================
@api_bp.route('/api/maestro/actualizar_nota', methods=['POST'])
def actualizar_nota():
    datos_recibidos = request.json
    lista_alumnos   = datos_recibidos.get('alumnos', [])
    maestro_id      = datos_recibidos.get('maestro_id')

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            for alumno in lista_alumnos:
                calif_id      = alumno.get('calificaciones_id')
                p1            = alumno.get('p1', 0)
                p2            = alumno.get('p2', 0)
                p3            = alumno.get('p3', 0)
                estudiante_id = alumno.get('estudiante_id')
                clase_id      = alumno.get('clase_id')

                if calif_id:
                    cursor.execute("""
                        UPDATE calificaciones
                        SET primer_parcial = %s, segundo_parcial = %s, tercer_parcial = %s
                        WHERE calificaciones_id = %s
                    """, (p1, p2, p3, calif_id))
                elif estudiante_id and clase_id:
                    cursor.execute("""
                        INSERT INTO calificaciones
                            (estudiante_id, maestro_id, id_grupo, primer_parcial, segundo_parcial, tercer_parcial, clase_id)
                        SELECT %s, cl.maestro_id, cl.id_grupo, %s, %s, %s, %s
                        FROM clases cl WHERE cl.clase_id = %s
                    """, (estudiante_id, p1, p2, p3, clase_id, clase_id))

            conexion.commit()
            return jsonify({"status": "success"}), 200
    except Exception as e:
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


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
                    e.no_control, e.nombre, e.ap_paterno,
                    c.primer_parcial, c.segundo_parcial, c.tercer_parcial,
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


# ============================================================
# HORARIO MAESTRO — OBTENER
# ============================================================
@api_bp.route('/api/maestro/horario/<no_maestro>', methods=['GET'])
def obtener_horario_maestro(no_maestro):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT no_maestro FROM maestros WHERE no_maestro = %s", (no_maestro,))
            if not cursor.fetchone():
                return jsonify({"status": "error", "mensaje": "Maestro no encontrado"}), 404

            cursor.execute("""
                SELECT cl.clase_id, cl.materia,
                       COALESCE(g.grupo, 'Sin grupo') AS grupo,
                       COALESCE(cl.total_horas, 0)    AS total_horas
                FROM clases cl
                LEFT JOIN grupo g ON cl.id_grupo = g.id_grupo
                WHERE cl.maestro_id = %s
                ORDER BY cl.clase_id ASC
            """, (no_maestro,))
            clases = cursor.fetchall()

            resultado = []
            for c in clases:
                clase_id, materia, grupo, total_horas = c
                cursor.execute("""
                    SELECT dia, hora_inicio, hora_fin
                    FROM clase_sesion
                    WHERE clase_id = %s
                    ORDER BY FIELD(dia,'Lun','Mar','Mié','Jue','Vie')
                """, (clase_id,))
                sesiones = [
                    {"dia": r[0], "inicio": r[1], "fin": r[2]}
                    for r in cursor.fetchall()
                ]
                resultado.append({
                    "clase_id":    clase_id,
                    "materia":     materia or "Sin materia",
                    "grupo":       grupo,
                    "total_horas": int(total_horas) if total_horas else 0,
                    "sesiones":    sesiones
                })

            return jsonify(resultado), 200
    except Exception as e:
        print(f"Error en GET /api/maestro/horario: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# HORARIO MAESTRO — ACTUALIZAR
# ============================================================
@api_bp.route('/api/maestro/horario/<no_maestro>/<int:clase_id>', methods=['PUT'])
def actualizar_horario_maestro(no_maestro, clase_id):
    datos       = request.json
    sesiones    = datos.get("sesiones", [])
    total_horas = datos.get("total_horas", 0)

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute(
                "SELECT clase_id FROM clases WHERE clase_id = %s AND maestro_id = %s",
                (clase_id, no_maestro)
            )
            if not cursor.fetchone():
                return jsonify({"status": "error", "mensaje": "Clase no encontrada o no autorizada"}), 404

            cursor.execute("DELETE FROM clase_sesion WHERE clase_id = %s", (clase_id,))
            for s in sesiones:
                cursor.execute("""
                    INSERT INTO clase_sesion (clase_id, dia, hora_inicio, hora_fin)
                    VALUES (%s, %s, %s, %s)
                """, (clase_id, s["dia"], s["inicio"], s["fin"]))

            cursor.execute(
                "UPDATE clases SET total_horas = %s WHERE clase_id = %s",
                (total_horas, clase_id)
            )
            conexion.commit()
            return jsonify({"status": "ok", "mensaje": "Horario actualizado"}), 200
    except Exception as e:
        print(f"Error en PUT /api/maestro/horario: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# ASISTENCIAS HOY — MAESTRO
# ============================================================
@api_bp.route('/api/maestro/asistencias_hoy/<no_maestro>', methods=['GET'])
def asistencias_hoy_maestro(no_maestro):
    hoy = datetime.now().date()
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            sql = """
                SELECT
                    e.nombre, e.ap_paterno, e.ap_materno,
                    cl.materia, cl.clase_id,
                    COALESCE(ac.presente, 0) AS presente,
                    e.estudiante_id, e.no_control, ac.asistencia_id,
                    g.grupo AS grupo_nombre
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
                    "asistencia_id": r[8],
                    "grupo":         r[9] or ""
                })
            return jsonify(resultado), 200
    except Exception as e:
        print(f"Error en /api/maestro/asistencias_hoy: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# PASAR LISTA MANUAL — MAESTRO
# ============================================================
@api_bp.route('/api/maestro/pasar_lista', methods=['POST'])
def pasar_lista():
    datos   = request.json
    alumnos = datos.get('alumnos', [])
    ahora   = datetime.now()

    ESTADOS = {'Presente': 1, 'Tardanza': 2, 'Ausente': 0}

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            for alumno in alumnos:
                estado_num    = ESTADOS.get(alumno.get('estado', 'Ausente'), 0)
                estudiante_id = alumno.get('estudiante_id')
                clase_id      = alumno.get('clase_id')
                asistencia_id = alumno.get('asistencia_id')

                if asistencia_id:
                    cursor.execute(
                        "UPDATE asistencia_clase SET presente = %s WHERE asistencia_id = %s",
                        (estado_num, asistencia_id)
                    )
                else:
                    cursor.execute("""
                        INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente)
                        VALUES (%s, %s, %s, %s)
                    """, (estudiante_id, clase_id, ahora, estado_num))
            conexion.commit()
            return jsonify({"status": "success"}), 200
    except Exception as e:
        print(f"Error en /api/maestro/pasar_lista: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# CANCELAR CLASE — MARCAR TODOS PRESENTE (solo 1 vez por día)
# ============================================================
@api_bp.route('/api/maestro/cancelar_clase/<int:clase_id>', methods=['POST'])
def cancelar_clase(clase_id):
    ahora = datetime.now()
    hoy   = ahora.date()
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:

            # ── Verificar si ya se canceló hoy ──
            cursor.execute(
                "SELECT ultima_cancelacion FROM clases WHERE clase_id = %s", (clase_id,)
            )
            fila = cursor.fetchone()
            if fila and fila[0] == hoy:
                return jsonify({
                    "status":  "ya_cancelada",
                    "mensaje": "Ya cancelaste esta clase hoy. Solo se puede cancelar una vez por día."
                }), 409

            # ── Obtener alumnos del grupo ──
            cursor.execute("""
                SELECT e.estudiante_id
                FROM estudiante e
                JOIN clases cl ON e.id_grupo = cl.id_grupo
                WHERE cl.clase_id = %s
            """, (clase_id,))
            alumnos = cursor.fetchall()

            if not alumnos:
                return jsonify({"status": "error", "mensaje": "No se encontraron alumnos"}), 404

            # ── DELETE + INSERT para cada alumno ──
            for (estudiante_id,) in alumnos:
                cursor.execute("""
                    DELETE FROM asistencia_clase
                    WHERE estudiante_id = %s AND clase_id = %s AND DATE(fecha) = %s
                """, (estudiante_id, clase_id, hoy))

                cursor.execute("""
                    INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente)
                    VALUES (%s, %s, %s, 1)
                """, (estudiante_id, clase_id, ahora))

            # ── Registrar la cancelación de hoy ──
            cursor.execute(
                "UPDATE clases SET ultima_cancelacion = %s WHERE clase_id = %s",
                (hoy, clase_id)
            )

            conexion.commit()
            return jsonify({
                "status":  "ok",
                "mensaje": f"{len(alumnos)} alumnos marcados como Presente.",
                "total":   len(alumnos)
            }), 200

    except Exception as e:
        conexion.rollback()
        print(f"Error en cancelar_clase: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


# ============================================================
# CAMBIAR CONTRASEÑA — MAESTRO
# ============================================================
@api_bp.route('/api/maestro/cambiar_contrasena', methods=['PUT'])
def cambiar_contrasena_maestro():
    datos            = request.json
    no_maestro       = datos.get('no_maestro')
    nueva_contrasena = datos.get('nueva_contrasena')
    confirmar        = datos.get('confirmar_contrasena')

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
# EXPORTAR ASISTENCIAS — EXCEL (formato pivot por fecha)
# ============================================================
@api_bp.route('/api/maestro/exportar_asistencias/<int:clase_id>', methods=['GET'])
def exportar_asistencias_excel(clase_id):
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Info de la clase
            cursor.execute(
                "SELECT materia, total_horas FROM clases WHERE clase_id = %s", (clase_id,)
            )
            clase       = cursor.fetchone()
            materia     = clase[0] if clase else "Clase"
            total_horas = int(clase[1]) if clase and clase[1] else 0
            minimo      = round(total_horas * 0.8)

            # Fechas únicas ordenadas
            cursor.execute("""
                SELECT DISTINCT DATE(fecha)
                FROM asistencia_clase
                WHERE clase_id = %s
                ORDER BY DATE(fecha) ASC
            """, (clase_id,))
            fechas = [r[0] for r in cursor.fetchall()]

            # Asistencias de todos los alumnos
            cursor.execute("""
                SELECT
                    e.no_control,
                    CONCAT(e.ap_paterno, ' ', e.ap_materno, ', ', e.nombre) AS alumno,
                    DATE(ac.fecha) AS fecha,
                    ac.presente
                FROM asistencia_clase ac
                JOIN estudiante e ON ac.estudiante_id = e.estudiante_id
                WHERE ac.clase_id = %s
                ORDER BY e.ap_paterno ASC, e.ap_materno ASC, ac.fecha ASC
            """, (clase_id,))
            filas = cursor.fetchall()

        # Pivot: {no_control: {nombre, {fecha: presente}}}
        alumnos = {}
        for no_control, nombre, fecha, presente in filas:
            if no_control not in alumnos:
                alumnos[no_control] = {'nombre': nombre, 'fechas': {}}
            alumnos[no_control]['fechas'][fecha] = int(presente) if presente is not None else 0

        # ── Estilos ──
        ROJO   = PatternFill("solid", fgColor="9E2323")
        GRIS   = PatternFill("solid", fgColor="333333")
        BLANCO = Font(color="FFFFFF", bold=True)

        COLORES = {
            0: PatternFill("solid", fgColor="2E0D0D"),
            1: PatternFill("solid", fgColor="0D2E1A"),
            2: PatternFill("solid", fgColor="2E200D"),
        }
        TEXTO = {
            0: Font(color="E05555", bold=True),
            1: Font(color="4CAF7D", bold=True),
            2: Font(color="F0B429", bold=True),
        }
        # Tardanza cuenta como asistencia (1)
        VALOR_DISPLAY = {0: 0, 1: 1, 2: 1}

        MESES = {1:'ene',2:'feb',3:'mar',4:'abr',5:'may',6:'jun',
                 7:'jul',8:'ago',9:'sep',10:'oct',11:'nov',12:'dic'}

        # Número total de columnas: NUM + NO.CONTROL + NOMBRE + fechas + TOTAL
        total_cols  = 3 + len(fechas) + 1
        ultima_col  = openpyxl.utils.get_column_letter(total_cols)
        col_total   = total_cols  # índice de la columna TOTAL ASISTENCIA

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Asistencias"

        # ── Fila 1: Título ──
        ws.merge_cells(f"A1:{ultima_col}1")
        ws["A1"] = f"Asistencias — {materia}"
        ws["A1"].font      = Font(color="FFFFFF", bold=True, size=14)
        ws["A1"].fill      = ROJO
        ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
        ws.row_dimensions[1].height = 28

        # ── Fila 2 (opcional): total horas ──
        if total_horas > 0:
            ws.merge_cells(f"A2:{ultima_col}2")
            ws["A2"] = f"Total horas: {total_horas}   |   Mínimo 80 %: {minimo} horas"
            ws["A2"].font      = Font(color="FFFFFF", size=10)
            ws["A2"].fill      = GRIS
            ws["A2"].alignment = Alignment(horizontal="center", vertical="center")
            header_row = 3
        else:
            header_row = 2

        # ── Fila de encabezados ──
        for col, texto in enumerate(["NUM", "NO. CONTROL", "NOMBRE DEL ALUMNO"], 1):
            c = ws.cell(row=header_row, column=col, value=texto)
            c.font = BLANCO; c.fill = GRIS
            c.alignment = Alignment(horizontal="center", vertical="center")

        for i, fecha in enumerate(fechas):
            col   = 4 + i
            label = f"{fecha.day:02d}-{MESES[fecha.month]}"
            c = ws.cell(row=header_row, column=col, value=label)
            c.font = BLANCO; c.fill = GRIS
            c.alignment = Alignment(horizontal="center", vertical="center")

        c = ws.cell(row=header_row, column=col_total, value="TOTAL\nASISTENCIA")
        c.font = BLANCO; c.fill = ROJO
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        ws.row_dimensions[header_row].height = 32

        # ── Filas de datos ──
        for fila_i, (no_control, info) in enumerate(alumnos.items(), header_row + 1):
            num = fila_i - header_row

            c = ws.cell(row=fila_i, column=1, value=num)
            c.alignment = Alignment(horizontal="center", vertical="center")

            c = ws.cell(row=fila_i, column=2, value=str(no_control))
            c.alignment = Alignment(horizontal="center", vertical="center")

            c = ws.cell(row=fila_i, column=3, value=info['nombre'])
            c.alignment = Alignment(vertical="center")

            total_asist = 0
            for i, fecha in enumerate(fechas):
                col = 4 + i
                val     = info['fechas'].get(fecha, 0)
                display = VALOR_DISPLAY[val]
                total_asist += display

                c = ws.cell(row=fila_i, column=col, value=display)
                c.fill      = COLORES[val]
                c.font      = TEXTO[val]
                c.alignment = Alignment(horizontal="center", vertical="center")

            c = ws.cell(row=fila_i, column=col_total, value=total_asist)
            c.font      = Font(bold=True, color="FFFFFF")
            c.fill      = PatternFill("solid", fgColor="0D2E1A") if total_asist > 0 else PatternFill("solid", fgColor="2E0D0D")
            c.alignment = Alignment(horizontal="center", vertical="center")

        # ── Anchos de columna ──
        ws.column_dimensions['A'].width = 6
        ws.column_dimensions['B'].width = 19
        ws.column_dimensions['C'].width = 36
        for i in range(len(fechas)):
            ws.column_dimensions[openpyxl.utils.get_column_letter(4 + i)].width = 9
        ws.column_dimensions[openpyxl.utils.get_column_letter(col_total)].width = 13

        output = io.BytesIO()
        wb.save(output)
        output.seek(0)

        return send_file(
            output,
            mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            as_attachment=True,
            download_name=f"asistencias_{materia.replace(' ', '_')}.xlsx"
        )

    except Exception as e:
        print(f"Error exportar Excel: {e}")
        return jsonify({"status": "error", "mensaje": str(e)}), 500
    finally:
        conexion.close()


def generar_codigo_aleatorio(longitud=4):
    return ''.join(random.choices(string.digits, k=longitud))


from zoneinfo import ZoneInfo

def obtener_clase_activa_por_horario_bd(maestro_id, ahora=None):
    if not ahora:
        zona_mx = ZoneInfo("America/Mexico_City")
        ahora = datetime.now(zona_mx)

    DIAS_MAP = {0: 'Lun', 1: 'Mar', 2: 'Mié', 3: 'Jue', 4: 'Vie', 5: 'Sáb', 6: 'Dom'}
    dia_actual  = DIAS_MAP.get(ahora.weekday(), '')
    hora_actual = ahora.strftime('%H:%M:%S')

    print(f"[DEBUG MAESTRO] Buscando clase para ID {maestro_id} el {dia_actual} a las {hora_actual}")

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            cursor.execute("""
                SELECT cs.clase_id
                FROM clase_sesion cs
                JOIN clases cl ON cs.clase_id = cl.clase_id
                WHERE cl.maestro_id = %s
                  AND cs.dia = %s
                  AND CAST(%s AS TIME) BETWEEN cs.hora_inicio AND cs.hora_fin
                LIMIT 1
            """, (maestro_id, dia_actual, hora_actual))
            resultado = cursor.fetchone()
            return resultado[0] if resultado else None
    except Exception as e:
        print(f"Error al buscar clase activa: {e}")
        return None
    finally:
        conexion.close()


# ============================================================
# OBTENER CÓDIGO DINÁMICO
# ============================================================
@api_bp.route('/api/maestro/codigo_clase/<int:maestro_id>', methods=['GET'])
def obtener_codigo_clase(maestro_id):
    zona_mx  = ZoneInfo("America/Mexico_City")
    ahora    = datetime.now(zona_mx)
    clase_id = obtener_clase_activa_por_horario_bd(maestro_id, ahora)

    if not clase_id:
        return jsonify({
            "status":  "error",
            "mensaje": "No tienes ninguna clase programada o activa en este horario."
        }), 400

    conexion = obtener_conexion()
    try:
        with conexion.cursor(dictionary=True) as cursor:
            cursor.execute(
                "SELECT cl.codigo_2fa, cl.actualizado_en, cl.materia "
                "FROM clases cl WHERE cl.clase_id = %s",
                (clase_id,)
            )
            fila = cursor.fetchone()

            if not fila:
                return jsonify({"status": "error", "mensaje": "Datos de la clase activa no encontrados."}), 404

            codigo_actual  = fila.get('codigo_2fa')
            actualizado_en = fila.get('actualizado_en')
            nombre_materia = fila.get('materia') or "Materia Activa"

            segundos_pasados = 0
            if actualizado_en:
                if actualizado_en.tzinfo is None:
                    actualizado_en = actualizado_en.replace(tzinfo=zona_mx)
                segundos_pasados = int((ahora - actualizado_en).total_seconds())

            segundos_restantes = 60 - segundos_pasados

            if not codigo_actual or segundos_restantes <= 0:
                codigo_actual = generar_codigo_aleatorio()
                ahora_naive   = ahora.replace(tzinfo=None)
                cursor.execute(
                    "UPDATE clases SET codigo_2fa = %s, actualizado_en = %s WHERE clase_id = %s",
                    (codigo_actual, ahora_naive, clase_id)
                )
                conexion.commit()
                segundos_restantes = 60

            return jsonify({
                "status":             "success",
                "clase_id":           clase_id,
                "materia":            nombre_materia,
                "codigo_2fa":         codigo_actual,
                "segundos_restantes": segundos_restantes
            }), 200

    except Exception as e:
        print(f"Error en GET /api/maestro/codigo_clase: {e}")
        return jsonify({"status": "error", "mensaje": f"Error interno: {str(e)}"}), 500
    finally:
        conexion.close()


# ============================================================
# ACTUALIZAR CÓDIGO MANUALMENTE
# ============================================================
@api_bp.route('/api/maestro/actualizar_codigo', methods=['POST'], strict_slashes=False)
def actualizar_codigo_clase():
    datos      = request.json or {}
    maestro_id = datos.get('maestro_id')

    if not maestro_id:
        return jsonify({"status": "error", "mensaje": "Falta el maestro_id para validar el horario."}), 400

    zona_mx  = ZoneInfo("America/Mexico_City")
    ahora    = datetime.now(zona_mx)
    clase_id = obtener_clase_activa_por_horario_bd(maestro_id, ahora)

    if not clase_id:
        return jsonify({
            "status":  "error",
            "mensaje": "Acción denegada. No estás dentro del tiempo establecido para ninguna de tus clases."
        }), 400

    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            nuevo_codigo = generar_codigo_aleatorio()
            ahora_naive  = ahora.replace(tzinfo=None)
            cursor.execute(
                "UPDATE clases SET codigo_2fa = %s, actualizado_en = %s WHERE clase_id = %s",
                (nuevo_codigo, ahora_naive, clase_id)
            )
            conexion.commit()

            return jsonify({
                "status":             "success",
                "clase_id":           clase_id,
                "mensaje":            "Código de asistencia refrescado con éxito.",
                "codigo_2fa":         nuevo_codigo,
                "segundos_restantes": 60
            }), 200

    except Exception as e:
        print(f"Error en /api/maestro/actualizar_codigo: {e}")
        return jsonify({"status": "error", "mensaje": f"Error en base de datos: {str(e)}"}), 500
    finally:
        conexion.close()
