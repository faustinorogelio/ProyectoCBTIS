import mysql.connector
import os

def obtener_conexion():

    connection = mysql.connector.connect(
        host=os.environ.get('MYSQLHOST'),
        user=os.environ.get('MYSQLUSER'),
        password=os.environ.get('MYSQLPASSWORD'),
        database=os.environ.get('MYSQLDATABASE'),
        port=os.environ.get('MYSQLPORT',3306)
    )
    return connection
    