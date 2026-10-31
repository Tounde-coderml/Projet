require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

//nos middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));


//Route pour testé l'api backend

app.get('/', (req, res) =>{
    res.status(200).json({
        message: 'Bienvenue sur notre Api backend !'
    });
});

//Démarrage du serveur

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
});
