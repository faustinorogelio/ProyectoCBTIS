import pymysql

def obtener_conexion():
    return pymysql.connect(host= "localhost", user="root", password="", db = "cbtis149",cursorclass=pymysql.cursors.DictCursor)
    