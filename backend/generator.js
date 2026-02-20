const amqp = require('amqplib');

// Configurazioni per la simulazione
const COMPAGNIE = ['Ryanair', 'EasyJet', 'Lufthansa', 'Ita Airways', 'British Airways'];
const AEROPORTI = ['FCO', 'MXP', 'LHR', 'CDG', 'JFK', 'BCN'];
const GIORNI_DA_SIMULARE = 30; // Simuliamo i prezzi per il prossimo mese

async function generaDati() {
    try {
        // Ci connettiamo a RabbitMQ (usiamo localhost perché lo lanciamo dal tuo Mac)
        const connection = await amqp.connect('amqp://localhost');
        const channel = await connection.createChannel();
        const queue = 'voli_log';

        await channel.assertQueue(queue, { durable: true });

        console.log("--- INIZIO GENERAZIONE VOLI ---");

        for (let i = 0; i < GIORNI_DA_SIMULARE; i++) {
            // Calcoliamo la data (oggi + i giorni)
            const data = new Date();
            data.setDate(data.getDate() + i);
            const dataStringa = data.toISOString().split('T')[0];

            // Per ogni giorno, generiamo voli per diverse tratte
            AEROPORTI.forEach(origine => {
                AEROPORTI.forEach(destinazione => {
                    if (origine !== destinazione) {
                        
                        // Generiamo 3 prezzi diversi per la stessa tratta lo stesso giorno
                        // per testare se il DB sceglie davvero il minimo!
                        for (let k = 0; k < 3; k++) {
                            const volo = {
                                compagnia: COMPAGNIE[Math.floor(Math.random() * COMPAGNIE.length)],
                                origine: origine,
                                destinazione: destinazione,
                                dataPartenza: dataStringa,
                                prezzo: parseFloat((Math.random() * (200 - 20) + 20).toFixed(2)) // Prezzo tra 20 e 200
                            };

                            const msg = JSON.stringify(volo);
                            channel.sendToQueue(queue, Buffer.from(msg));
                        }
                    }
                });
            });
        }

        console.log(`[OK] Inviati centinaia di voli a RabbitMQ per i prossimi ${GIORNI_DA_SIMULARE} giorni.`);
        
        // Chiudiamo dopo un breve delay per sicurezza
        setTimeout(() => {
            connection.close();
            process.exit(0);
        }, 2000);

    } catch (error) {
        console.error("[ERRORE GENERATORE]", error);
    }
}

generaDati();