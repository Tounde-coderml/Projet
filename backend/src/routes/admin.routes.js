
const express = require('express');
const router = express.Router();

const { verifierAuthentification } = require('../middlewares/auth.middleware');
const { verifierPermission } = require('../middlewares/permission.middleware');

// Toutes les routes d'administration nécessitent une authentification
router.use(verifierAuthentification);

// Toutes les routes d'administration sont réservées au SUPER_ADMIN
router.use(verifierPermission('*'));

// Les routes administratives seront ajoutées ici.

module.exports = router;
