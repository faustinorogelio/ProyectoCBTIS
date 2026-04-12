import mysql.connector
import os

def obtener_conexion():

    host_db = os.getenv('DB_HOST', 'db')
    return mysql.connector.connect(
        
        host=host_db, 
        user='root',
        password='cbtis149',
        database='cbtis149',
        port=3306
        
   
    )
    