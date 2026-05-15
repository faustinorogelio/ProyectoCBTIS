FROM python:3.9-slim

WORKDIR /app

# Copiamos el requirements que está en la misma carpeta que el Dockerfile
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiamos todo el contenido de LogicaPy al interior de /app
COPY . .

# Usamos el puerto que Railway asigna dinámicamente
CMD gunicorn --bind 0.0.0.0:${PORT:-8080} app:app

