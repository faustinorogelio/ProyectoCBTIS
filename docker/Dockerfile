FROM python:3.9-slim

WORKDIR /app

# Copiamos los requerimientos desde la carpeta logicapy
COPY LogicaPy/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiamos TODO el contenido de logicapy a la carpeta de trabajo /app
COPY LogicaPy/ .

# Ejecutamos app.py (que ahora está en la raíz de /app dentro del contenedor)
CMD ["python", "app.py"]