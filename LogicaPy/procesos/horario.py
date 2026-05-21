from datetime import datetime

from datetime import datetime

def obtener_clase_activa_por_horario(clases_lista, ahora=None):
    """
    Evalúa las sesiones devueltas por la base de datos (ya filtradas por el query anterior)
    y determina cuál coincide con el día y la hora exacta del servidor.
    """
    if not ahora:
        ahora = datetime.now()
        
    # Mapeo de días estándar para coincidir con la columna 'dia' de la tabla clase_sesion
    ORDEN_DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
    dia_actual_str = ORDEN_DIAS[ahora.weekday()]
    
    hora_actual_str = ahora.strftime('%H:%M')
    
    for clase in clases_lista:
        # Soporte híbrido: Si es un diccionario (DictCursor) o una tupla común
        if isinstance(clase, dict):
            clase_id = clase.get('clase_id')
            dia_clase = clase.get('Dias')
            horario_completo = clase.get('Horario')  # Formato "HH:MM-HH:MM" generado por el CONCAT
        else:
            # Según tu nuevo query: (cl.clase_id, cs.dia, CONCAT(...))
            if len(clase) < 3:
                continue
            clase_id, dia_clase, horario_completo = clase[0], clase[1], clase[2]

        if not dia_clase or not horario_completo:
            continue

        # 1. FILTRO DE DÍA: Compara directo el día (ej: "Lun" == "Lun")
        # Agregamos acento a "Mié" y "Sáb" por si acaso tu BD los guarda con codificación estricta
        dia_clase_limpio = str(dia_clase).strip().replace('Mie', 'Mié').replace('Sab', 'Sáb')
        if dia_actual_str != dia_clase_limpio:
            continue

        # 2. FILTRO DE HORA: El string ya viene como "07:00-09:00" directo del CONCAT del SQL
        partes = horario_completo.split('-')
        if len(partes) < 2:
            continue
            
        hora_inicio = partes[0].strip()
        hora_fin = partes[1].strip()

        # Compara las cadenas de texto directamente en formato 24 horas ("07:30" <= "08:15" <= "09:00")
        if hora_inicio <= hora_actual_str <= hora_fin:
            return clase_id

    return None