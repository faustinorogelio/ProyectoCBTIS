from datetime import datetime

def obtener_clase_activa_por_horario(clases_lista, ahora=None):
    """
    Filtra las clases de la base de datos mapeando los campos 'Dias' y 'Horario'
    para encontrar cuál coincide exactamente con el momento actual.
    """
    if not ahora:
        ahora = datetime.now()
        
    # 1. Obtener el día actual en el formato de tu base de datos (Lun, Mar, Mié, Jue, Vie)
    ORDEN_DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
    dia_actual_str = ORDEN_DIAS[ahora.weekday()]
    
    for clase in clases_lista:
        # Extraemos los valores dinámicamente si es un diccionario
        dias_clase = clase.get('Dias')
        horario = clase.get('Horario')
        clase_id = clase.get('clase_id')
        
        if not dias_clase or not horario:
            continue
            
        # 2. FILTRO 1: ¿La clase se imparte el día de hoy?
        # Convierte "Lun,Mié" en lista ['Lun', 'Mié'] y busca si hoy ('Lun') está dentro
        dias_lista = [d.strip() for d in str(dias_clase).replace('-', ',').split(',')]
        if dia_actual_str not in dias_lista:
            continue  # Si hoy no toca esta materia, se la salta de inmediato
            
        # 3. FILTRO 2: ¿Estamos en el rango de horas correcto?
        horario_str = str(horario).strip().strip('"')
        partes = horario_str.replace('–', '-').split('-') # Soporta guiones normales y largos
        if len(partes) < 2:
            continue

        try:
            hora_inicio = datetime.strptime(partes[0].strip(), '%H:%M').replace(
                year=ahora.year, month=ahora.month, day=ahora.day
            )
            hora_fin = datetime.strptime(partes[1].strip(), '%H:%M').replace(
                year=ahora.year, month=ahora.month, day=ahora.day
            )
        except ValueError:
            continue # Si el formato de hora está mal puesto en la BD, evita que truene

        # Si el reloj del servidor está entre la hora de inicio y fin, encontramos la clase activa
        if hora_inicio <= ahora <= hora_fin:
            return clase_id 
            
    return None