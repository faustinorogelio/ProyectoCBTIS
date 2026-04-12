

from flask import send_file
import qrcode
import random
from io import BytesIO #Para que la imagen no se descargue
import os






    
    
def generar_qr(control, ipUs):
    numeroAl = random.randint(1,256) + int(control) 
   
    url = f"http://{ipUs}/registrar/{control}"

    img = qrcode.make(url)
    
    # Guardamos en memoria (BytesIO) para no llenar el disco de archivos .png
    buf = BytesIO()
    img.save(buf)
    buf.seek(0)
    return buf




