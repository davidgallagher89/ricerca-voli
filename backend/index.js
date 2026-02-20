// ==========================================
// 1. IMPORTIAMO GLI STRUMENTI NECESSARI
// ==========================================
const express = require('express'); 
const amqp = require('amqplib');    
const sequelize = require('./database'); // Importiamo la connessione a PostgreSQL 
const Volo = require('./Volo'); // Importiamo il modello Volo per poter interagire con la tabella "voli" del database
const CalendarioPrezzo = require('./CalendarioPrezzo');
const cors = require('cors'); // Importiamo il modello CalendarioPrezzo per poter interagire con la tabella "calendario_prezzi" del database

// ==========================================
// 2. CONFIGURAZIONI INIZIALI
// ==========================================
const app = express();
app.use(cors()); // Abilitiamo CORS per permettere al Frontend di comunicare con il Backend 
app.use(express.json());
const PORT = 3000;     
const RETRY_DELAY = 5000; 

// Permette al nostro server di leggere i dati in formato JSON
app.use(express.json());

// ==========================================
// 3. LOGICA DI CONNESSIONE A RABBITMQ
// ==========================================
async function connectRabbit() {
    console.log("[INFO] Tentativo di connessione a RabbitMQ...");
    
    try {
        const connection = await amqp.connect('amqp://rabbitmq');
        const channel = await connection.createChannel();
        
        const queue = 'voli_log';
        await channel.assertQueue(queue, { durable: true }); 

        console.log("[OK] Connesso a RabbitMQ! In attesa dei messaggi...");
        channel.consume(queue, async (msg) => {
            if (msg !== null) {
                try {
                    // 1. Trasformiamo il messaggio da "byte" grezzi a un oggetto JavaScript
                    const contenuto = msg.content.toString();
                    const datiVolo = JSON.parse(contenuto);
                    
                    console.log("[RABBITMQ] Nuovo messaggio ricevuto:", datiVolo);

                    // 2. Salviamo i dati nella tabella PostgreSQL usando il Modello
                    await Volo.create({
                        compagnia: datiVolo.compagnia,
                        origine: datiVolo.origine,
                        destinazione: datiVolo.destinazione,
                        dataPartenza: datiVolo.dataPartenza,
                        prezzo: datiVolo.prezzo
                    });
                    
                    console.log("[DB] Volo salvato con successo nel database.");

                    // 3. Diciamo a RabbitMQ che abbiamo finito (Acknowledge)
                    channel.ack(msg);
                } catch (error) {
                    console.error("[ERRORE] Impossibile salvare il volo:", error.message);
                    // In caso di errore (es. dati mancanti), diciamo a RabbitMQ 
                    // di non rimettere il messaggio in coda per evitare loop infiniti
                    channel.nack(msg, false, false);
                }
            }
        });
        
        connection.on("error", (err) => {
            console.error("[ERRORE] Errore di connessione a RabbitMQ, riprovo...");
            setTimeout(connectRabbit, RETRY_DELAY);
        });

        return channel;
    } catch (error) {
        console.error("[ATTENZIONE] RabbitMQ non e' ancora pronto. Prossimo tentativo tra 5 secondi...");
        setTimeout(connectRabbit, RETRY_DELAY); 
    }
}

// ==========================================
// 4. LE ROTTE
// ==========================================
app.get('/', (req, res) => {
    res.send('Il Backend dei voli e attivo, connesso a RabbitMQ e a PostgreSQL.');
});
// Rotta per il Frontend: restituisce i prezzi minimi del calendario
app.get('/api/calendario', async (req, res) => {
    try {
        // Leggiamo i parametri dall'URL (es. ?partenza=FCO&destinazione=LHR)
        const { partenza, destinazione } = req.query;
        
        // Prepariamo il filtro per il database
        let filtro = {};
        if (partenza && destinazione) {
            filtro = {
                origine: partenza,
                destinazione: destinazione
            };
        }

        // Chiediamo al database tutti i record che corrispondono al filtro
        const datiCalendario = await CalendarioPrezzo.findAll({
            where: filtro,
            order: [['dataPartenza', 'ASC']] // Li ordiniamo per data
        });

        // Inviamo i dati al Frontend in formato JSON
        res.json(datiCalendario);
    } catch (error) {
        console.error("[ERRORE API] Impossibile recuperare il calendario:", error);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});


// ==========================================
// 5. AVVIO CENTRALIZZATO DEL SISTEMA
// ==========================================
async function startServer() {
    try {
        // Passo 1: Verifichiamo la connessione al Database
        console.log("[INFO] Tentativo di connessione al database PostgreSQL...");
        await sequelize.authenticate();
        console.log("[OK] Connessione al database stabilita con successo.");
        await sequelize.sync({ alter: true });
        console.log("[OK] Tabelle del database sincronizzate.");
        // -----------------------------------------------------------------
        // CREAZIONE DEL TRIGGER POSTGRESQL
        // -----------------------------------------------------------------
        console.log("[INFO] Configurazione del Trigger per il calendario...");
        
        await sequelize.query(`
            -- 1. Creiamo la funzione che fa il lavoro sporco
            CREATE OR REPLACE FUNCTION aggiorna_calendario_prezzi()
            RETURNS TRIGGER AS $$
            BEGIN
                -- Inserisce il nuovo prezzo, oppure lo aggiorna se esiste già e il nuovo è inferiore
                INSERT INTO calendario_prezzi ("origine", "destinazione", "dataPartenza", "prezzo_minimo", "createdAt", "updatedAt")
                VALUES (NEW.origine, NEW.destinazione, NEW."dataPartenza", NEW.prezzo, NOW(), NOW())
                ON CONFLICT ("origine", "destinazione", "dataPartenza")
                DO UPDATE SET
                    prezzo_minimo = LEAST(calendario_prezzi.prezzo_minimo, EXCLUDED.prezzo_minimo),
                    "updatedAt" = NOW();

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;

            -- 2. Eliminiamo il vecchio trigger se esiste (per evitare duplicati al riavvio)
            DROP TRIGGER IF EXISTS trigger_aggiorna_calendario ON voli;

            -- 3. Colleghiamo la funzione alla tabella 'voli'
            CREATE TRIGGER trigger_aggiorna_calendario
            AFTER INSERT OR UPDATE ON voli
            FOR EACH ROW
            EXECUTE FUNCTION aggiorna_calendario_prezzi();
        `);
        console.log("[OK] Trigger configurato con successo.");
        // -----------------------------------------------------------------

        // Passo 2: Avviamo la connessione a RabbitMQ
        connectRabbit();

        // Passo 3: Apriamo le porte del server web
        app.listen(PORT, () => {
            console.log(`[INFO] Server Express in ascolto sulla porta ${PORT}`);
        });

    } catch (error) {
        // Se il database non risponde, stampiamo l'errore e riproviamo dopo 5 secondi
        console.error("[ERRORE] Impossibile connettersi al database:", error.message);
        console.log("[INFO] Riprovo ad avviare il sistema tra 5 secondi...");
        setTimeout(startServer, RETRY_DELAY);
    }
}

// Eseguiamo la funzione di avvio
startServer();