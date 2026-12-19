
const db = require('../config/db');
const crypto = require('crypto');

const NOMBRE_MAX_TENTATIVES = 5;
const NOMBRE_MAX_DEMANDES = 3;

const VERIFICATION_FIELDS = `
    id_code,
    matricule,
    type_verification,
    email_destinataire,
    code_hash,
    date_expiration,
    nombre_tentatives,
    nombre_demandes,
    date_debut_fenetre,
    bloque_jusqua,
    utilise_le,
    invalide_le,
    (bloque_jusqua IS NOT NULL AND bloque_jusqua > NOW()) AS est_bloque,
    (date_debut_fenetre IS NULL OR date_debut_fenetre <= DATE_SUB(NOW(), INTERVAL 10 MINUTE)) AS fenetre_expiree,
    (code_hash IS NOT NULL AND date_expiration > NOW() AND utilise_le IS NULL AND invalide_le IS NULL AND nombre_tentatives < ${NOMBRE_MAX_TENTATIVES}) AS code_actif`;

async function verrouillerVerification(connection, matricule, typeVerification) {
    await connection.execute(
        `INSERT INTO CodeVerification (matricule, type_verification)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE id_code = LAST_INSERT_ID(id_code)`,
        [matricule, typeVerification]
    );

    const [rows] = await connection.execute(
        `SELECT ${VERIFICATION_FIELDS}
         FROM CodeVerification
         WHERE matricule = ? AND type_verification = ?
         FOR UPDATE`,
        [matricule, typeVerification]
    );

    return rows[0];
}

function codeCorrespond(codeHashEnregistre, codeHashFourni) {
    if (
        typeof codeHashEnregistre !== 'string' ||
        typeof codeHashFourni !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(codeHashEnregistre) ||
        !/^[a-f0-9]{64}$/i.test(codeHashFourni)
    ) {
        return false;
    }

    return crypto.timingSafeEqual(
        Buffer.from(codeHashEnregistre, 'hex'),
        Buffer.from(codeHashFourni, 'hex')
    );
}

async function verifierCodeDansTransaction(connection, verification, codeHashFourni) {
    if (!verification) {
        return false;
    }

    if (!verification.code_actif) {
        if (verification.code_hash && !verification.est_bloque) {
            await connection.execute(
                `UPDATE CodeVerification
                 SET code_hash = NULL, invalide_le = NOW()
                 WHERE id_code = ?`,
                [verification.id_code]
            );
        }
        return false;
    }

    if (!codeCorrespond(verification.code_hash, codeHashFourni)) {
        const tentatives = Number(verification.nombre_tentatives) + 1;
        const invalider = tentatives >= NOMBRE_MAX_TENTATIVES;

        await connection.execute(
            `UPDATE CodeVerification
             SET nombre_tentatives = ?,
                 code_hash = IF(?, NULL, code_hash),
                 invalide_le = IF(?, NOW(), invalide_le)
             WHERE id_code = ?`,
            [tentatives, invalider, invalider, verification.id_code]
        );

        return false;
    }

    return true;
}

exports.trouverEtudiantAutoriseParMatricule = async (matricule) => {
    const [rows] = await db.execute(
        `SELECT id_etudiant, matricule, nom, prenom, id_classe
         FROM EtudiantAutorise
         WHERE matricule = ?
         LIMIT 1`,
        [matricule]
    );

    return rows[0] || null;
};

exports.trouverCompteRecuperationParEmail = async (email) => {
    const [rows] = await db.execute(
        `SELECT u.id_user, u.matricule, u.email, u.statut_compte, r.nom_role AS role
         FROM Utilisateur u
         INNER JOIN Role r ON u.id_role = r.id_role
         WHERE u.email = ?
         LIMIT 1`,
        [email]
    );

    const utilisateur = rows[0];
    if (!utilisateur || !['ETUDIANT', 'REPRESENTANT'].includes(utilisateur.role)) {
        return null;
    }

    return utilisateur;
};

exports.enregistrerDemandeCode = async ({ matricule, typeVerification, email, codeHash }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();
        const verification = await verrouillerVerification(
            connection,
            matricule,
            typeVerification
        );

        if (verification.est_bloque) {
            await connection.commit();
            return { status: 'BLOQUE' };
        }

        let nombreDemandes = Number(verification.nombre_demandes);
        const fenetreExpiree = Boolean(verification.fenetre_expiree);

        if (fenetreExpiree) {
            nombreDemandes = 0;
        }

        if (nombreDemandes >= NOMBRE_MAX_DEMANDES) {
            await connection.execute(
                `UPDATE CodeVerification
                 SET bloque_jusqua = DATE_ADD(NOW(), INTERVAL 10 MINUTE),
                     code_hash = NULL,
                     invalide_le = NOW()
                 WHERE id_code = ?`,
                [verification.id_code]
            );
            await connection.commit();
            return { status: 'BLOQUE' };
        }

        nombreDemandes += 1;
        await connection.execute(
            `UPDATE CodeVerification
             SET email_destinataire = ?,
                 code_hash = ?,
                 date_creation = NOW(),
                 date_expiration = DATE_ADD(NOW(), INTERVAL 10 MINUTE),
                 nombre_tentatives = 0,
                 nombre_demandes = ?,
                 date_debut_fenetre = IF(?, NOW(), date_debut_fenetre),
                 bloque_jusqua = NULL,
                 utilise_le = NULL,
                 invalide_le = NULL
             WHERE id_code = ?`,
            [email, codeHash, nombreDemandes, fenetreExpiree, verification.id_code]
        );

        await connection.commit();
        return { status: 'ENREGISTRE' };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

exports.invaliderCode = async (matricule, typeVerification) => {
    await db.execute(
        `UPDATE CodeVerification
         SET code_hash = NULL, invalide_le = NOW()
         WHERE matricule = ? AND type_verification = ? AND utilise_le IS NULL`,
        [matricule, typeVerification]
    );
};

exports.verifierCodeDemande = async ({ matricule, typeVerification, email, codeHash }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();
        const verification = await verrouillerVerification(
            connection,
            matricule,
            typeVerification
        );
        const codeValide = await verifierCodeDansTransaction(
            connection,
            verification,
            codeHash
        );

        const emailCorrespond = !email || (
            verification &&
            (verification.email_destinataire || '').toLowerCase() === email.toLowerCase()
        );

        await connection.commit();
        return { status: codeValide && emailCorrespond ? 'VALIDE' : 'CODE_INVALIDE' };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

exports.activerCompteAvecCode = async ({ matricule, email, codeHash, motDePasseHash }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();
        const verification = await verrouillerVerification(
            connection,
            matricule,
            'ACTIVATION'
        );

        const codeValide = await verifierCodeDansTransaction(
            connection,
            verification,
            codeHash
        );

        if (!codeValide) {
            await connection.commit();
            return { status: 'CODE_INVALIDE' };
        }

        if ((verification.email_destinataire || '').toLowerCase() !== email.toLowerCase()) {
            await connection.commit();
            return { status: 'CODE_INVALIDE' };
        }

        const [etudiants] = await connection.execute(
            `SELECT nom, prenom, id_classe
             FROM EtudiantAutorise
             WHERE matricule = ?
             LIMIT 1
             FOR UPDATE`,
            [matricule]
        );

        if (etudiants.length === 0) {
            await connection.commit();
            return { status: 'ETUDIANT_NON_AUTORISE' };
        }

        const [comptes] = await connection.execute(
            `SELECT id_user
             FROM Utilisateur
             WHERE matricule = ? OR email = ?
             LIMIT 1
             FOR UPDATE`,
            [matricule, email]
        );

        if (comptes.length > 0) {
            await connection.execute(
                `UPDATE CodeVerification
                 SET code_hash = NULL, invalide_le = NOW()
                 WHERE id_code = ?`,
                [verification.id_code]
            );
            await connection.commit();
            return { status: 'COMPTE_EXISTANT' };
        }

        const [roles] = await connection.execute(
            `SELECT id_role FROM Role WHERE nom_role = 'ETUDIANT' LIMIT 1`
        );

        if (roles.length === 0) {
            throw new Error('Rôle ETUDIANT introuvable.');
        }

        const [resultat] = await connection.execute(
            `INSERT INTO Utilisateur
             (matricule, nom, prenom, email, mot_de_passe, statut_compte, id_role, id_classe)
             VALUES (?, ?, ?, ?, ?, 'ACTIF', ?, ?)`,
            [
                matricule,
                etudiants[0].nom,
                etudiants[0].prenom,
                email,
                motDePasseHash,
                roles[0].id_role,
                etudiants[0].id_classe
            ]
        );

        await connection.execute(
            `UPDATE CodeVerification
             SET code_hash = NULL, utilise_le = NOW()
             WHERE id_code = ?`,
            [verification.id_code]
        );

        await connection.commit();
        return { status: 'ACTIVE', id_user: resultat.insertId };
    } catch (error) {
        await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            return { status: 'COMPTE_EXISTANT' };
        }
        throw error;
    } finally {
        connection.release();
    }
};

exports.reinitialiserMotDePasseAvecCode = async ({ matricule, email, codeHash, motDePasseHash }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();
        const verification = await verrouillerVerification(
            connection,
            matricule,
            'RECUPERATION'
        );

        const codeValide = await verifierCodeDansTransaction(
            connection,
            verification,
            codeHash
        );

        if (!codeValide) {
            await connection.commit();
            return { status: 'CODE_INVALIDE' };
        }

        if ((verification.email_destinataire || '').toLowerCase() !== email.toLowerCase()) {
            await connection.commit();
            return { status: 'CODE_INVALIDE' };
        }

        const [comptes] = await connection.execute(
            `SELECT u.id_user, u.email
             FROM Utilisateur u
             INNER JOIN Role r ON u.id_role = r.id_role
             WHERE u.matricule = ?
               AND u.email = ?
               AND r.nom_role IN ('ETUDIANT', 'REPRESENTANT')
             LIMIT 1
             FOR UPDATE`,
            [matricule, email]
        );

        if (comptes.length === 0) {
            await connection.execute(
                `UPDATE CodeVerification
                 SET code_hash = NULL, invalide_le = NOW()
                 WHERE id_code = ?`,
                [verification.id_code]
            );
            await connection.commit();
            return { status: 'CODE_INVALIDE' };
        }

        await connection.execute(
            `UPDATE Utilisateur SET mot_de_passe = ? WHERE id_user = ?`,
            [motDePasseHash, comptes[0].id_user]
        );

        await connection.execute(
            `UPDATE CodeVerification
             SET code_hash = NULL, utilise_le = NOW()
             WHERE id_code = ?`,
            [verification.id_code]
        );

        await connection.commit();
        return { status: 'REINITIALISE' };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Rechercher un utilisateur par son adresse email
exports.trouverParEmail = async (email) => {
    const [rows] = await db.execute(
        'SELECT * FROM Utilisateur WHERE email = ?',
        [email]
    );

    return rows[0] || null;
};

// Rechercher un utilisateur par son matricule
exports.trouverParMatricule = async (matricule) => {
    const [rows] = await db.execute(
        'SELECT * FROM Utilisateur WHERE matricule = ?',
        [matricule]
    );

    return rows[0] || null;
};


// Rechercher un utilisateur par son identifiant avec son rôle
exports.trouverParId = async (id_user) => {
    const [rows] = await db.execute(
        `SELECT
            u.id_user,
            u.matricule,
            u.nom,
            u.prenom,
            u.email,
            u.statut_compte,
            u.date_creation,
            u.date_fin_role,
            u.id_role,
            u.id_classe,
            r.nom_role AS role
         FROM Utilisateur u
         INNER JOIN Role r ON u.id_role = r.id_role
         WHERE u.id_user = ?`,
        [id_user]
    );

    return rows[0] || null;
};

// Créer un nouvel utilisateur
exports.creer = async (utilisateur) => {
    const {
        matricule = null,
        nom,
        prenom,
        email,
        mot_de_passe,
        id_role,
        id_classe = null
    } = utilisateur;

    const [result] = await db.execute(
        `INSERT INTO Utilisateur
        (matricule, nom, prenom, email, mot_de_passe, id_role, id_classe)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            matricule,
            nom,
            prenom,
            email,
            mot_de_passe,
            id_role,
            id_classe
        ]
    );

    return result.insertId;
};

// Rechercher un utilisateur par email ou matricule
exports.trouverParEmailOuMatricule = async (identifiant) => {
    const [rows] = await db.execute(
        `SELECT *
         FROM Utilisateur
         WHERE email = ? OR matricule = ?
         LIMIT 1`,
        [identifiant, identifiant]
    );

    return rows[0] || null;
};

// Rechercher les informations nécessaires à une connexion par email
exports.trouverPourConnexionParEmail = async (email) => {
    const [rows] = await db.execute(
        `SELECT
            u.id_user,
            u.matricule,
            u.nom,
            u.prenom,
            u.email,
            u.mot_de_passe,
            u.statut_compte,
            u.id_role,
            r.nom_role AS role
         FROM Utilisateur u
         INNER JOIN Role r ON u.id_role = r.id_role
         WHERE u.email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0] || null;
};

// Rechercher les informations nécessaires à une connexion par matricule
exports.trouverPourConnexionParMatricule = async (matricule) => {
    const [rows] = await db.execute(
        `SELECT
            u.id_user,
            u.matricule,
            u.nom,
            u.prenom,
            u.email,
            u.mot_de_passe,
            u.statut_compte,
            u.id_role,
            r.nom_role AS role
         FROM Utilisateur u
         INNER JOIN Role r ON u.id_role = r.id_role
         WHERE u.matricule = ?
         LIMIT 1`,
        [matricule]
    );

    return rows[0] || null;
};
