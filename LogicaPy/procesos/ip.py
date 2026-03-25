import socket

def get_local_ip():
    try:
        # Crea un socket a un destino arbitrario para obtener la IP de la interfaz
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip_address = s.getsockname()[0]
        s.close()
        return ip_address
    except socket.error:
        # En caso de error, intenta un método alternativo
        hostname = socket.gethostname()
        ip_address = socket.gethostbyname(hostname)
        return ip_address