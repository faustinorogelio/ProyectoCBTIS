#Codigo para sacar el numero del control del alumno de la base de datis

import mysql.connector

conexion = mysql.connector.connect(
    host="localhost",
    user="root",
    password="",
    database="DB - CBTIS 149"
)

cursor = conexion.cursor() #para poder usar comandos de sql

cursor.execute("SELECT 'NUMERO DE CONTROL ' FROM estudiante WHERE estudiante_id = 1") 
#se pondra el numero de control real cuando se tenga en el db

resultado = cursor.fetchone()

print(resultado[0] if resultado else "Alumno no encontrado") #lo manda a pantalla

conexion.close()