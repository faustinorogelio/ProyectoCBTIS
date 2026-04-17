FROM python:3.9-slim

WORKDIR /app

# Instalamos dependencias primero para aprovechar el cache de Docker
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiamos el resto del código
COPY . .

# CAMBIO CLAVE: Usamos Gunicorn en lugar de "python app.py"
# Railway ignora el puerto 5000 y asigna uno dinámico en la variable $PORT
CMD ["gunicorn", "--bind", "0.0.0.0:8080", "app:app"]