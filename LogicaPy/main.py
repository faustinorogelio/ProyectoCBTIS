from flask import Flask, render_template, request, redirect, flash

from procesos.NoControlDelDB import ejecutar_sistema,Hora
from procesos.generarqr import generar_qr
from procesos.ip import get_local_ip


if __name__ == "__main__":
    idal = 1
    alumno = ejecutar_sistema(idal)

    ip = get_local_ip()

    NoControl = list(alumno.values())[0]
    generar_qr(NoControl,ip)
    print(str(Hora(0)))
    


    

