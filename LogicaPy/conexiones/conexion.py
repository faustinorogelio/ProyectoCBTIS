import mysql.connector
import os



def obtener_conexion():
    port_val = os.environ.get('MYSQLPORT')
    connection = mysql.connector.connect(
        host=os.environ.get('MYSQLHOST'),
        user=os.environ.get('MYSQLUSER'),
        password=os.environ.get('MYSQLPASSWORD'),
        database=os.environ.get('MYSQLDATABASE'),
        port=int(port_val) if port_val and port_val.strip() else 3306
    )
    return connection
    