# 1. Partiamo dall'immagine ufficiale di Node.js (versione 22 su Alpine Linux)
FROM node:22-alpine

# 2. Creiamo la cartella dove vivrà il codice dentro il container
WORKDIR /usr/src/app
# 3. Copiamo i file delle dipendenze per installarle
# Usiamo il carattere jolly (*) per copiare sia package.json che package-lock.json
COPY package*.json ./

# 4. Installiamo le librerie (eseguito durante la creazione dell'immagine)
RUN npm install

# 5. Copiamo tutto il resto del codice del tuo backend
COPY . .

# 6. Diciamo a Docker quale comando usare per avviare il server
CMD ["node", "index.js"]