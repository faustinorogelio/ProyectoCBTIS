FROM python:3.9-slim

WORKDIR /app

# Copiamos todo el contenido del repo (ahora sí incluye INTERFAZ y LogicaPy)
COPY . .

# Instalamos las librerías usando la ruta correcta
RUN pip install --no-cache-dir -r LogicaPy/requirements.txt

# El comando de arranque debe apuntar a la carpeta LogicaPy
CMD gunicorn --bind 0.0.0.0:${PORT:-8080} LogicaPy.app:app
