from datetime import datetime

from datetime import datetime

def obtener_clase_activa_por_horario(clases_lista, ahora=None):
    """
    Evalúa las sesiones devueltas por la base de datos ajustando el reloj
    a la hora local de México para evitar desfases con el servidor en la nube.
    """
    if not ahora:
        # Forzamos a que 'ahora' use la hora exacta de México Central (Morelia)
        zona_mx = ZoneInfo("America/Mexico_City")
        ahora = datetime.now(zona_mx)
        
    # Mapeo de días estándar (ahora garantizamos que use el día correcto de México)
    ORDEN_DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
    dia_actual_str = ORDEN_DIAS[ahora.weekday()]
    
    hora_actual_str = ahora.strftime('%H:%M')
    
    # Imprime esto en la consola de Railway para que verifiques que ya da la hora real
    print(f"[DEBUG ASISTENCIA] Hora México: {dia_actual_str} {hora_actual_str}")
    
    for clase in clases_lista:
        if isinstance(clase, dict):
            clase_id = clase.get('clase_id')
            dia_clase = clase.get('Dias')
            horario_completo = clase.get('Horario')
        else:
            if len(clase) < 3:
                continue
            clase_id, dia_clase, horario_completo = clase[0], clase[1], clase[2]

        if not dia_clase or not horario_completo:
            continue

        # Limpiamos acentos por si acaso
        dia_clase_limpio = str(dia_clase).strip().replace('Mie', 'Mié').replace('Sab', 'Sáb')
        if dia_actual_str != dia_clase_limpio:
            continue

        # Separamos el formato HH:MM-HH:MM generado por tu consulta
        partes = horario_completo.split('-')
        if len(partes) < 2:
            continue
            
        hora_inicio = partes[0].strip()
        hora_fin = partes[1].strip()

        # Validación final de rangos
        if hora_inicio <= hora_actual_str <= hora_fin:
            return clase_id

    return None