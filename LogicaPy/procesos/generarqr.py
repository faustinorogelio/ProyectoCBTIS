import qrcode
from flask import send_file

   
    
def obtener_imagen_qr(no_control, aleatorio):
    # IMPORTANTE: Aquí creamos la URL real que va a abrir la cámara del maestro
    url_maestro = f"https://proyectocbtis-production.up.railway.app/api/validar_qr/{no_control}/{aleatorio}"
    
    # Opcional: Aquí puedes hacer un UPDATE en tu BD para guardar cuál es el 'aleatorio' actual del alumno
    
    img = qrcode.make(url_maestro)
    buf = io.BytesIO()
    img.save(buf, format='PNG')
    buf.seek(0)
    
    return send_file(buf, mimetype='image/png')





