
require('dotenv').config();

const db = require('../config/db');
const bcrypt = require('bcryptjs');

async function createAdmin() {
    try {
        const nom = 'ADMIN';
        const prenom = 'Principal';
        const email = 'admin@epreuve.com';
        const motDePasse = 'Admin@123456';

        // Vérifier si le compte existe déjà
        const [existing] = await db.execute(
            'SELECT id_user FROM Utilisateur WHERE email = ?',
            [email]
        );

        if (existing.length > 0) {
            console.log('Ce compte administrateur existe déjà.');
            return;
        }

        // Récupérer le rôle SUPER_ADMIN
        const [roles] = await db.execute(
            'SELECT id_role FROM Role WHERE nom_role = ?',
            ['SUPER_ADMIN']
        );

        if (roles.length === 0) {
            throw new Error('Rôle SUPER_ADMIN introuvable.');
        }

        // Hacher le mot de passe
        const hash = await bcrypt.hash(motDePasse, 12);

        // Créer le compte administrateur
        await db.execute(
            `INSERT INTO Utilisateur
            (nom, prenom, email, mot_de_passe, statut_compte, id_role)
            VALUES (?, ?, ?, ?, 'ACTIF', ?)`,
            [nom, prenom, email, hash, roles[0].id_role]
        );

        console.log('Compte SUPER_ADMIN créé avec succès.');

    } catch (error) {
        console.error('Erreur :', error.message);
    } finally {
        await db.end();
    }
}

createAdmin();
