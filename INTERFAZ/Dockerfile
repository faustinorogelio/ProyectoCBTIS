# Usamos Node 20 o superior por React 19
FROM node:20-alpine

WORKDIR /app

# Instalamos la utilidad de Expo globalmente
RUN npm install -g expo-cli

# Copiamos los archivos de dependencias
COPY package*.json ./

# Instalamos todo (incluyendo las types de TS y devDependencies)
RUN npm install

# Copiamos el resto del código del equipo de UI
COPY . .

# Puertos que Expo necesita para comunicarse con el celular (Expo Go)
EXPOSE 8081

CMD ["npx", "expo", "start", "--host", "lan"]