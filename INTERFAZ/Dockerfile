FROM node:20-alpine

WORKDIR /app

# Copiamos solo los archivos de dependencias
COPY package*.json ./

# Instalamos todo (esto creará node_modules dentro del contenedor)
RUN npm install

# Copiamos el resto de los archivos
COPY . .

# Exponemos el puerto de Metro
EXPOSE 8081

# Ejecutamos expo usando npx (la versión moderna) y forzamos a que escuche en todas las redes
CMD ["npx", "expo", "start", "--host", "lan"]