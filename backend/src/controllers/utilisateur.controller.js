
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const utilisateurModel = require('../models/utilisateur.model');
const jwt = require('jsonwebtoken');
const emailService = require('../services/email.service');

const EMAIL_REGEXP = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MESSAGE_IDENTIFIANTS_INVALIDES = 'Identifiant ou mot de passe incorrect.';
const MESSAGE_RECUPERATION = 'Si un compte correspond à cette adresse e-mail, un code sera envoyé.';

function normaliserMatricule(matricule) {
    if (
        typeof matricule !== 'string' ||
        /[\u0000-\u001F\u007F]/.test(matricule)
    ) {
        return null;
    }

    const valeur = matricule.trim().toUpperCase();
    return valeur && valeur.length <= 30 ? valeur : null;
}

function normaliserEmail(email) {
    if (typeof email !== 'string' || /[\u0000-\u001F\u007F]/.test(email)) {
        return null;
    }

    const valeur = email.trim().toLowerCase();
    return valeur.length <= 150 && EMAIL_REGEXP.test(valeur) ? valeur : null;
}

function motDePasseValide(motDePasse) {
    return typeof motDePasse === 'string' &&
        motDePasse.length >= 9 &&
        /\p{L}/u.test(motDePasse) &&
        /\d/.test(motDePasse);
}

function creerCodeVerification() {
    return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

function codeVerificationValide(code) {
    return typeof code === 'string' && /^[0-9]{6}$/.test(code);
}

function hacherCodeVerification(typeVerification, matricule, code) {
    const secret = process.env.VERIFICATION_CODE_SECRET;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
        throw new Error('VERIFICATION_CODE_SECRET absent ou trop court.');
    }

    return crypto
        .createHmac('sha256', secret)
        .update(`${typeVerification}:${matricule}:${code}`)
        .digest('hex');
}

function reponseValidation(res) {
    return res.status(400).json({ message: 'Les informations fournies sont invalides.' });
}

exports.demanderCodeActivation = async (req, res) => {
    const matricule = normaliserMatricule(req.body && req.body.matricule);
    const email = normaliserEmail(req.body && req.body.email);

    if (!matricule || !email) {
        return reponseValidation(res);
    }

    try {
        const etudiant = await utilisateurModel.trouverEtudiantAutoriseParMatricule(matricule);
        if (!etudiant) {
            return res.status(404).json({ message: 'Activation impossible avec ces informations.' });
        }

        const compteExistant = await utilisateurModel.trouverParMatricule(matricule);
        const emailExistant = await utilisateurModel.trouverParEmail(email);
        if (compteExistant || emailExistant) {
            return res.status(409).json({ message: 'Activation impossible avec ces informations.' });
        }

        const code = creerCodeVerification();
        const codeHash = hacherCodeVerification('ACTIVATION', matricule, code);
        const demande = await utilisateurModel.enregistrerDemandeCode({
            matricule,
            typeVerification: 'ACTIVATION',
            email,
            codeHash
        });

        if (demande.status === 'BLOQUE') {
            return res.status(429).json({ message: 'Trop de demandes. Réessayez dans 10 minutes.' });
        }

        try {
            await emailService.envoyerCode(email, code, 'ACTIVATION');
        } catch (error) {
            await utilisateurModel.invaliderCode(matricule, 'ACTIVATION');
            console.error('Échec de l’envoi du code d’activation :', error.message);
            return res.status(503).json({ message: 'Impossible d’envoyer le code pour le moment.' });
        }

        return res.status(202).json({ message: 'Un code de vérification a été envoyé à cette adresse.' });
    } catch (error) {
        console.error('Erreur lors de la demande d’activation :', error.message);
        return res.status(500).json({ message: 'Une erreur est survenue lors de l’activation.' });
    }
};

exports.activerEtudiant = async (req, res) => {
    const matricule = normaliserMatricule(req.body && req.body.matricule);
    const email = normaliserEmail(req.body && req.body.email);
    const { code, mot_de_passe } = req.body || {};

    if (!codeVerificationValide(code)) {
        return res.status(400).json({
            message: 'Le code de vérification doit contenir exactement 6 chiffres.'
        });
    }

    if (
        !matricule ||
        !email ||
        !motDePasseValide(mot_de_passe)
    ) {
        return res.status(400).json({
            message: 'Le code ou le mot de passe ne respecte pas les critères requis.'
        });
    }

    try {
        const codeHash = hacherCodeVerification('ACTIVATION', matricule, code);
        const verification = await utilisateurModel.verifierCodeDemande({
            matricule,
            typeVerification: 'ACTIVATION',
            email,
            codeHash
        });

        if (verification.status !== 'VALIDE') {
            return res.status(400).json({ message: 'Le code est invalide ou expiré.' });
        }

        const motDePasseHash = await bcrypt.hash(mot_de_passe, 12);
        const resultat = await utilisateurModel.activerCompteAvecCode({
            matricule,
            email,
            codeHash,
            motDePasseHash
        });

        if (resultat.status === 'ACTIVE') {
            return res.status(201).json({
                message: 'Votre compte étudiant est activé.',
                id_user: resultat.id_user
            });
        }

        if (resultat.status === 'COMPTE_EXISTANT' || resultat.status === 'ETUDIANT_NON_AUTORISE') {
            return res.status(409).json({ message: 'Activation impossible avec ces informations.' });
        }

        return res.status(400).json({ message: 'Le code est invalide ou expiré.' });
    } catch (error) {
        console.error('Erreur lors de l’activation du compte :', error.message);
        return res.status(500).json({ message: 'Une erreur est survenue lors de l’activation.' });
    }
};

exports.demanderCodeRecuperation = async (req, res) => {
    const email = normaliserEmail(req.body && req.body.email);
    if (!email) {
        return reponseValidation(res);
    }

    try {
        const utilisateur = await utilisateurModel.trouverCompteRecuperationParEmail(email);

        if (utilisateur) {
            const code = creerCodeVerification();
            const codeHash = hacherCodeVerification('RECUPERATION', utilisateur.matricule, code);
            const demande = await utilisateurModel.enregistrerDemandeCode({
                matricule: utilisateur.matricule,
                typeVerification: 'RECUPERATION',
                email,
                codeHash
            });

            if (demande.status !== 'BLOQUE') {
                try {
                    await emailService.envoyerCode(email, code, 'RECUPERATION');
                } catch (error) {
                    await utilisateurModel.invaliderCode(utilisateur.matricule, 'RECUPERATION');
                    console.error('Échec de l’envoi du code de récupération :', error.message);
                }
            }
        }

        return res.status(202).json({ message: MESSAGE_RECUPERATION });
    } catch (error) {
        console.error('Erreur lors de la demande de récupération :', error.message);
        // Réponse identique même si la base ou le transport de courrier est indisponible.
        return res.status(202).json({ message: MESSAGE_RECUPERATION });
    }
};

exports.reinitialiserMotDePasse = async (req, res) => {
    const email = normaliserEmail(req.body && req.body.email);
    const { code, nouveau_mot_de_passe } = req.body || {};

    if (!codeVerificationValide(code)) {
        return res.status(400).json({
            message: 'Le code de vérification doit contenir exactement 6 chiffres.'
        });
    }

    if (
        !email ||
        !motDePasseValide(nouveau_mot_de_passe)
    ) {
        return res.status(400).json({
            message: 'Le code ou le mot de passe ne respecte pas les critères requis.'
        });
    }

    try {
        const utilisateur = await utilisateurModel.trouverCompteRecuperationParEmail(email);
        if (!utilisateur) {
            return res.status(400).json({ message: 'Le code est invalide ou expiré.' });
        }

        const { matricule } = utilisateur;
        const codeHash = hacherCodeVerification('RECUPERATION', matricule, code);
        const verification = await utilisateurModel.verifierCodeDemande({
            matricule,
            typeVerification: 'RECUPERATION',
            email,
            codeHash
        });

        if (verification.status !== 'VALIDE') {
            return res.status(400).json({ message: 'Le code est invalide ou expiré.' });
        }

        const motDePasseHash = await bcrypt.hash(nouveau_mot_de_passe, 12);
        const resultat = await utilisateurModel.reinitialiserMotDePasseAvecCode({
            matricule,
            email,
            codeHash,
            motDePasseHash
        });

        if (resultat.status !== 'REINITIALISE') {
            return res.status(400).json({ message: 'Le code est invalide ou expiré.' });
        }

        return res.status(200).json({ message: 'Votre mot de passe a été réinitialisé.' });
    } catch (error) {
        console.error('Erreur lors de la réinitialisation du mot de passe :', error.message);
        return res.status(500).json({ message: 'Une erreur est survenue lors de la réinitialisation.' });
    }
};

// Connexion commune des utilisateurs
exports.seConnecter = async (req, res) => {
    try {
        const { matricule, email, mot_de_passe } = req.body || {};
        const connexionSuperAdmin = email !== undefined;
        const identifiant = connexionSuperAdmin ? email : matricule;

        // Vérifier les champs sans révéler si un compte existe.
        if (
            typeof identifiant !== 'string' ||
            !identifiant.trim() ||
            typeof mot_de_passe !== 'string' ||
            !mot_de_passe ||
            /[\u0000-\u001F\u007F]/.test(identifiant)
        ) {
            return res.status(400).json({
                message: 'Identifiants invalides.'
            });
        }

        const identifiantNettoye = identifiant.trim();

        if (connexionSuperAdmin && (
            identifiantNettoye.length > 150 ||
            !EMAIL_REGEXP.test(identifiantNettoye)
        )) {
            return res.status(400).json({
                message: 'Identifiants invalides.'
            });
        }

        if (!connexionSuperAdmin && identifiantNettoye.length > 30) {
            return res.status(400).json({
                message: 'Identifiants invalides.'
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET non configuré.');
            return res.status(500).json({
                message: 'Le service de connexion est indisponible.'
            });
        }

        // Le SUPER_ADMIN utilise son email ; les autres comptes utilisent le matricule.
        const utilisateur = connexionSuperAdmin
            ? await utilisateurModel.trouverPourConnexionParEmail(identifiantNettoye)
            : await utilisateurModel.trouverPourConnexionParMatricule(identifiantNettoye);

        const roleAutorise = connexionSuperAdmin
            ? utilisateur && utilisateur.role === 'SUPER_ADMIN'
            : utilisateur && ['ETUDIANT', 'REPRESENTANT'].includes(utilisateur.role);

        if (!utilisateur || !roleAutorise || utilisateur.statut_compte !== 'ACTIF') {
            return res.status(401).json({
                message: MESSAGE_IDENTIFIANTS_INVALIDES
            });
        }

        // Vérifier le mot de passe
        const motDePasseValide = await bcrypt.compare(
            mot_de_passe,
            utilisateur.mot_de_passe
        );

        if (!motDePasseValide) {
            return res.status(401).json({
                message: MESSAGE_IDENTIFIANTS_INVALIDES
            });
        }

        // Générer le jeton JWT
        const token = jwt.sign(
            {
                id_user: utilisateur.id_user,
                role: utilisateur.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '1d',
                algorithm: 'HS256'
            }
        );

        return res.status(200).json({
            message: 'Connexion réussie.',
            token,
            utilisateur: {
                id_user: utilisateur.id_user,
                nom: utilisateur.nom,
                prenom: utilisateur.prenom,
                email: utilisateur.email,
                role: utilisateur.role
            }
        });

    } catch (error) {
        console.error('Erreur connexion :', error.message);

        return res.status(500).json({
            message: 'Une erreur est survenue lors de la connexion.'
        });
    }
};
