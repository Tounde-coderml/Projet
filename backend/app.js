
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./src/config/db');
const PORT = process.env.PORT || 3000;

const app = express();

// Importation des routes
const indexRoute = require('./src/routes/index.routes');
const utilisateurRoute = require('./src/routes/utilisateur.routes');
const adminRoute = require('./src/routes/admin.routes');

// Middlewares généraux
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes de l'API
app.use('/api', indexRoute);
app.use('/api/utilisateurs', utilisateurRoute);
app.use('/api/admin', adminRoute);

// Route d'accueil
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Bienvenue sur notre API backend !'
    });
});

// Démarrer le serveur après vérification de la base de données


const demarrerServeur = async () => {
    try {
        const connection = await db.getConnection();
        connection.release();

        app.listen(PORT, () => {
            console.log(`Serveur démarré sur le port ${PORT}`);
        });

    } catch (error) {
        console.error(
            'Impossible de démarrer le serveur :',
            error.message
        );

        process.exit(1);
    }
};

demarrerServeur();
