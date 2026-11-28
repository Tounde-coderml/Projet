
const jwt = require('jsonwebtoken');
const utilisateurModel = require('../models/utilisateur.model');

// Vérifier si l'utilisateur est connecté
const verifierAuthentification = async (req, res, next) => {

    const entete = req.headers.authorization;

    const correspondanceJeton = typeof entete === 'string'
        ? entete.match(/^Bearer\s+(\S+)$/i)
        : null;

    if (!correspondanceJeton) {
        return res.status(401).json({
            message: 'Authentification requise.'
        });
    }

    const token = correspondanceJeton[1];

    let decoded;

    // 1. Vérifier le jeton JWT
    try {
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET non configuré.');
            return res.status(500).json({
                message: 'Le service d’authentification est indisponible.'
            });
        }

        decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });

        if (!Number.isInteger(decoded.id_user) || decoded.id_user <= 0) {
            return res.status(401).json({
                message: 'Jeton invalide ou expiré.'
            });
        }

    } catch (error) {
        return res.status(401).json({
            message: 'Jeton invalide ou expiré.'
        });
    }

    // 2. Vérifier l'existence et le statut du compte
    try {
        const utilisateur = await utilisateurModel.trouverParId(
            decoded.id_user
        );

        if (!utilisateur) {
            return res.status(401).json({
                message: 'Utilisateur introuvable.'
            });
        }

        if (utilisateur.statut_compte !== 'ACTIF') {
            return res.status(403).json({
                message: 'Votre compte est désactivé.'
            });
        }

        // 3. Rendre l'utilisateur disponible pour les routes suivantes
        req.utilisateur = utilisateur;

        next();

    } catch (error) {
        console.error('Erreur lors de la vérification du compte :', error);

        return res.status(500).json({
            message: 'Erreur interne lors de la vérification de votre compte.'
        });
    }
};

module.exports = { verifierAuthentification };
