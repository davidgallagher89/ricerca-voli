const { Sequelize } = require('sequelize');

// Inizializziamo Sequelize con le credenziali del nostro docker-compose
const sequelize = new Sequelize('voli_db', 'admin', 'password123', {
    host: 'database', // Corrisponde al nome del servizio nel docker-compose.yml
    dialect: 'postgres',
    logging: false    // Disattiva i log di ogni singola query per mantenere il terminale pulito
});

module.exports = sequelize;