

from flask import send_file
import qrcode
import random
from io import BytesIO #Para que la imagen no se descargue
import os






def generar_qr(control,ipUs):
    
    numeroAl = random.randint(1,256) + int(control) 
    url = f"http://{ipUs}{numeroAl}"

    img = qrcode.make(url)
    img.save("Prueba.png")
    print(ipUs)
    return os.startfile("Prueba.png")




