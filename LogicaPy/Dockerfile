FROM python:3.9-slim

WORKDIR /app

# Como el contexto será la carpeta LogicaPy, 
# el archivo ya está "ahí mismo".
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiamos todo lo que hay en LogicaPy al contenedor
COPY . .

CMD ["python", "app.py"]