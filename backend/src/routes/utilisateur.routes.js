
const express = require('express');
const router = express.Router();

const utilisateurController = require('../controllers/utilisateur.controller');

// Connexion commune des étudiants, représentants et administrateurs
router.post('/connexion', utilisateurController.seConnecter);

// Activation initiale d'un compte étudiant
router.post('/activation/demander-code', utilisateurController.demanderCodeActivation);
router.post('/activation/activer', utilisateurController.activerEtudiant);

// Récupération du mot de passe
router.post('/mot-de-passe/demander-code', utilisateurController.demanderCodeRecuperation);
router.post('/mot-de-passe/reinitialiser', utilisateurController.reinitialiserMotDePasse);

module.exports = router;
