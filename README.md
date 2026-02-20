Ricerca Voli - Piattaforma Full Stack
Un'applicazione completa per il monitoraggio e la ricerca di prezzi voli in tempo reale. Il sistema utilizza un'architettura orchestrata con Docker, un sistema di messaggistica asincrona e un database relazionale con logica di ottimizzazione dei prezzi.

Architettura del Progetto
Il progetto è suddiviso in quattro componenti principali che comunicano tra loro:

Frontend: Sviluppato in React, offre un'interfaccia utente dinamica con ricerca predittiva (Autocomplete) e visualizzazione dei dati in formato tabellare.

Backend: Un'API Node.js/Express che gestisce la logica di business e l'integrazione tra i servizi.

Database: PostgreSQL gestito tramite l'ORM Sequelize. Include un Trigger SQL per il calcolo automatico del prezzo minimo per tratta e data.

Message Broker: RabbitMQ per l'ingestione asincrona dei dati dei voli, simulando un flusso di dati reale da vari fornitori.

Tecnologie Utilizzate
Frontend: React, CSS3, JavaScript (ES6+).

Backend: Node.js, Express, Sequelize.

Database: PostgreSQL.

Infrastruttura: Docker, Docker Compose.

Messaging: RabbitMQ (AMQP).

Come avviare il progetto
Prerequisiti
Docker e Docker Compose installati.

Node.js e npm (necessari per il modulo frontend).

1. Avvio dei Servizi (Docker)
Dalla cartella principale, avvia i container per Database, Broker e Backend:

Bash
docker-compose up -d
2. Avvio del Frontend
Entra nella cartella frontend e avvia il server di sviluppo React:

Bash
cd frontend
npm start
L'applicazione sarà disponibile all'indirizzo http://localhost:3001.

3. Generazione Dati (Simulatore)
Per popolare il database con voli simulati, esegui lo script di generazione dalla cartella backend:

Bash
cd backend
node generator.js