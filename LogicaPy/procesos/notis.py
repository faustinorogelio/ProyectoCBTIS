from conexiones.conexion import obtener_conexion
from flask import Flask, Blueprint, jsonify, send_from_directory, request, send_file
import requests
import os
import firebase_admin
from firebase_admin import credentials, messaging
from exponent_server_sdk import PushClient, PushMessage

api_bp = Blueprint('api', __name__)


@api_bp.route('/api/guardar_token', methods=['POST'])
def guardar_token():
    datos = request.json
    no_control = datos.get('no_control')
    token = datos.get('token')
    
    conexion = obtener_conexion()
    try:
        with conexion.cursor() as cursor:
            # Asegúrate de tener la columna push_token en tu tabla estudiante
            cursor.execute("UPDATE estudiante SET push_token = %s WHERE no_control = %s", (token, no_control))
        conexion.commit()
        return jsonify({"status": "ok"}), 200
    finally:
        conexion.close()


def enviar_notificacion_expo(push_token, titulo, mensaje):
    url = "https://exp.host/--/api/v2/push/send"
    payload = {
        "to": push_token,
        "title": titulo,
        "body": mensaje,
        "sound": "default",
        "data": {"click_action": "FLUTTER_NOTIFICATION_CLICK"}
    }
    
    res = requests.post(url, json=payload)
    return res.json()


# Obtener la ruta de la carpeta actual
directorio_actual = os.path.dirname(os.path.abspath(__file__))
ruta_final = os.path.join(directorio_actual, "firebase-key.json")

# Solo inicializar si el archivo existe
if os.path.exists(ruta_final):
    if not firebase_admin._apps:
        cred = credentials.Certificate(ruta_final)
        firebase_admin.initialize_app(cred)
        print("✅ Firebase inicializado correctamente")
else:
    print(f"❌ ERROR: El archivo no se encuentra en: {ruta_final}")

# 2. Función para enviar la notificación
def enviar_push(token_destino, titulo, mensaje):
    try:
        message = messaging.Message(
            notification=messaging.Notification(
                title=titulo,
                body=mensaje,
            ),
            token=token_destino,
        )
        response = messaging.send(message)
        print('Notificación enviada con éxito:', response)
        return True
    except Exception as e:
        print('Error enviando notificación:', e)
        return False

def disparar_notificacion_prueba(token_dispositivo):
    """
    Envía una notificación push con prioridad alta.
    """
    # Configuramos el mensaje con prioridad alta para que "despierte" al móvil
    mensaje = messaging.Message(
        notification=messaging.Notification(
            title="🔔 Prueba de Sistema",
            body="El proceso de notificación automática funciona correctamente.",
        ),
        android=messaging.AndroidConfig(
            priority='high',
            notification=messaging.AndroidNotification(
                sound='default',
                default_sound=True,
                notification_priority='PRIORITY_MAX'
            ),
        ),
        token=token_dispositivo,
    )

# 1. Función auxiliar para enviar (mantenla fuera de la ruta para reusarla)
def enviar_notificacion_expo(token_expo, titulo, mensaje):
    try:
        response = PushClient().publish(
            PushMessage(to=token_expo, title=titulo, body=mensaje)
        )
        print(f"✅ Notificación de login enviada a {token_expo}")
    except Exception as e:
        print(f"❌ Error al enviar notificación: {e}")