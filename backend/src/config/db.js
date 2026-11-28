
const mysql = require('mysql2/promise');
require('dotenv').config();

// Vérifier les variables indispensables
const variablesRequises = [
    'DB_HOST',
    'DB_USER',
    'DB_NAME'
];

for (const variable of variablesRequises) {
    if (!process.env[variable]) {
        throw new Error(
            `Configuration manquante : ${variable} dans le fichier .env`
        );
    }
}

// Créer le pool de connexions MariaDB
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Vérifier la connexion à la base de données
const verifierConnexion = async () => {
    let connection;

    try {
        connection = await pool.getConnection();

        console.log('Connexion à la base de données réussie !');

    } catch (error) {
        console.error(
            'Erreur de connexion à la base de données :',
            error.message
        );

        throw error;

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// Vérification initiale de la connexion
verifierConnexion().catch(async () => {
    await pool.end();
    process.exit(1);
});

// Exporter directement le pool
module.exports = pool;
