const { DataTypes } = require('sequelize');
const sequelize = require('./database');

// Definiamo il modello "Volo"
const Volo = sequelize.define('Volo', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4, // Genera automaticamente un ID unico
        primaryKey: true
    },
    compagnia: {
        type: DataTypes.STRING,
        allowNull: false // Questo campo e' obbligatorio
    },
    origine: {
        type: DataTypes.STRING(3), // Codice aeroporto a 3 lettere, es: FCO
        allowNull: false
    },
    destinazione: {
        type: DataTypes.STRING(3), // Codice aeroporto a 3 lettere, es: LHR
        allowNull: false
    },
    dataPartenza: {
        type: DataTypes.DATEONLY, // Solo la data, senza l'orario (es. 2026-03-15)
        allowNull: false
    },
    prezzo: {
        type: DataTypes.FLOAT, // Numero con la virgola
        allowNull: false
    }
}, {
    tableName: 'voli', // Il nome effettivo della tabella nel database
    timestamps: true   // Aggiunge in automatico le colonne "createdAt" e "updatedAt"
});

module.exports = Volo;