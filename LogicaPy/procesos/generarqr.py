

from flask import send_file
import qrcode
from io import BytesIO #Para que la imagen no se descargue
import os


   
    
def generar_qr(control,num): 
    url = f"proyectocbtis-production.up.railway.app/api/asistencia/{control}/{num}"

    img = qrcode.make(url)
    
    # Guardamos en memoria (BytesIO) para no llenar el disco de archivos .png
    buf = BytesIO()
    img.save(buf)
    buf.seek(0)
    return buf






