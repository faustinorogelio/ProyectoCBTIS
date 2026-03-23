

from flask import send_file
import qrcode
import random
from io import BytesIO #Para que la imagen no se descargue
import os


def generar_qr(control):
    ip = input("introduce la IP " ) # Prueba para servidor local 
    numeroAl = random.randint(1,256) + control 
    url = f"http://{ip}{numeroAl}"

    img = qrcode.make(url)
    img.save("Prueba.png")
    return os.startfile("Prueba.png")


generar_qr(222222)

