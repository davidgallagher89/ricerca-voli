const { DataTypes } = require('sequelize');
const sequelize = require('./database');

const CalendarioPrezzo = sequelize.define('CalendarioPrezzo', {
    origine: {
        type: DataTypes.STRING(3),
        allowNull: false
    },
    destinazione: {
        type: DataTypes.STRING(3),
        allowNull: false
    },
    dataPartenza: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    prezzo_minimo: {
        type: DataTypes.FLOAT,
        allowNull: false
    }
}, {
    tableName: 'calendario_prezzi',
    timestamps: true,
    // Creiamo un indice unico: non possono esistere due righe con la stessa rotta nello stesso giorno
    indexes: [
        {
            unique: true,
            fields: ['origine', 'destinazione', 'dataPartenza']
        }
    ]
});

module.exports = CalendarioPrezzo;