from flask import Flask, jsonify, send_from_directory, request 
from procesos.generarqr import *
from flask_cors import CORS
import os
from functools import wraps
from procesos.notis import api_bp
from procesos.alumno import api_bp
from procesos.maestro import api_bp
from procesos.admin import api_bp


# Localizar la carpeta dist
base_dir = os.path.dirname(os.path.abspath(__file__))
dist_folder = os.path.abspath(os.path.join(base_dir, "..", "INTERFAZ", "dist"))
app = Flask(__name__, static_folder=dist_folder, static_url_path='')
CORS(app)
 
"""# Reemplaza tu función get_user_identifier por esta:
def get_user_identifier():
    # Para el login, usamos solo la IP para no interferir con la lectura del JSON
    if request.path in ['/api/login_alumno/', '/api/login_maestro/']:
        return get_remote_address()
    
    # Para otras rutas que usen el Header
    no_control = request.headers.get("X-No-Control")
    if no_control:
        return f"user:{no_control}"
        
    return get_remote_address()

limiter = Limiter(
    get_user_identifier,
    app=app,
    default_limits=["300 per day", "30 per minute"],
    storage_uri="memory://"
)

@app.errorhandler(429)
def ratelimit_handler(e):
    return jsonify({
        "status": "error",
        "code": 429,
        "mensaje": "Demasiadas solicitudes. Por favor espera un momento e intenta de nuevo."
    }), 429"""
 
# ============================================================
# DECORADOR DE ROL
# ============================================================
def requiere_rol(*roles_permitidos):
    def decorador(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            rol = request.headers.get('X-Rol')
            if not rol or int(rol) not in roles_permitidos:
                return jsonify({"status": "error", "mensaje": "Acceso denegado"}), 403
            return f(*args, **kwargs)
        return wrapper
    return decorador
 







# Ejemplo de uso cuando el alumno registra entrada:
# token_alumno = "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
# enviar_notificacion_expo(token_alumno, "¡Bienvenido!", "Se ha registrado tu entrada al plantel.")

# ============================================================
# RUTAS ESTÁTICAS
# ============================================================


@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')
 
@app.route('/login')
def login_page():
    return send_from_directory(app.static_folder, 'login.html')


 


@app.errorhandler(404)
def handle_404(e):
    # Capturamos el path que causó el error 404
    # (Quitamos la diagonal inicial para que os.path.join no se rompa)
    path = request.path.lstrip('/') 
    file_path = os.path.join(app.static_folder, path)
    
    # Si de verdad era un archivo estático que no existe (.js viejo, imagen borrada), dejamos el 404
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return e, 404
        
    # Si es una ruta virtual de React, le entregamos el index.html
    return send_from_directory(app.static_folder, 'index.html')

 
app.register_blueprint(api_bp)

@app.route('/<path:path>')
def catch_all(path):
    # 1. Primero revisamos si lo que piden es un archivo real (un .js, .css, una imagen)
    file_path = os.path.join(app.static_folder, path)
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return send_from_directory(app.static_folder, path)
    
    # 2. Si no es un archivo físico (es decir, es una ruta de React Router como /opcionesMaestro/AdminProtocoloACME)
    # Mandamos el index.html para que el frontend tome el control.
    return send_from_directory(app.static_folder, 'index.html')

# ============================================================
# ARRANQUE
# ============================================================
if __name__ == "__main__":

    port = int(os.environ.get("PORT", 8080))
    app.run(host='0.0.0.0', port=port)