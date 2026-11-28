const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const bcrypt = require('bcryptjs');

const appelsModele = [];
let hashMotDePasse;
let utilisateurRetourne;
const utilisateurModelPath = require.resolve('../src/models/utilisateur.model');
const controleurPath = require.resolve('../src/controllers/utilisateur.controller');
const jwtSecretInitial = process.env.JWT_SECRET;

require.cache[utilisateurModelPath] = {
    id: utilisateurModelPath,
    filename: utilisateurModelPath,
    loaded: true,
    exports: {
        async trouverPourConnexionParMatricule(valeur) {
            appelsModele.push({ methode: 'matricule', valeur });
            return utilisateurRetourne;
        },
        async trouverPourConnexionParEmail(valeur) {
            appelsModele.push({ methode: 'email', valeur });
            return utilisateurRetourne;
        }
    }
};

delete require.cache[controleurPath];
const utilisateurController = require('../src/controllers/utilisateur.controller');

before(async () => {
    hashMotDePasse = await bcrypt.hash('MotDePasse123', 4);
    process.env.JWT_SECRET = 'secret-de-test-uniquement';
});

after(() => {
    if (jwtSecretInitial === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = jwtSecretInitial;
    }
});

function creerReponse() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

async function connecter(body, compte) {
    appelsModele.length = 0;
    utilisateurRetourne = compte;
    const res = creerReponse();
    await utilisateurController.seConnecter({ body }, res);
    return { res, appels: [...appelsModele] };
}

test('étudiant : recherche par matricule nettoyé', async () => {
    const { res, appels } = await connecter(
        { matricule: '  ETU001  ', mot_de_passe: 'MotDePasse123' },
        { id_user: 1, matricule: 'ETU001', role: 'ETUDIANT', statut_compte: 'ACTIF', mot_de_passe: hashMotDePasse }
    );

    assert.equal(res.statusCode, 200);
    assert.deepEqual(appels, [{ methode: 'matricule', valeur: 'ETU001' }]);
});

test('représentant : recherche par matricule', async () => {
    const { res, appels } = await connecter(
        { matricule: 'REP001', mot_de_passe: 'MotDePasse123' },
        { id_user: 2, matricule: 'REP001', role: 'REPRESENTANT', statut_compte: 'ACTIF', mot_de_passe: hashMotDePasse }
    );

    assert.equal(res.statusCode, 200);
    assert.deepEqual(appels, [{ methode: 'matricule', valeur: 'REP001' }]);
});

test('SUPER_ADMIN : recherche par email nettoyé', async () => {
    const { res, appels } = await connecter(
        { email: '  admin@example.test  ', mot_de_passe: 'MotDePasse123' },
        { id_user: 3, email: 'admin@example.test', role: 'SUPER_ADMIN', statut_compte: 'ACTIF', mot_de_passe: hashMotDePasse }
    );

    assert.equal(res.statusCode, 200);
    assert.deepEqual(appels, [{ methode: 'email', valeur: 'admin@example.test' }]);
});

for (const [nom, body] of [
    ['corps vide', {}],
    ['champ matricule absent', { mot_de_passe: 'MotDePasse123' }],
    ['ancien champ générique seul', { identifiant: 'ETU001', mot_de_passe: 'MotDePasse123' }],
    ['mot de passe absent', { matricule: 'ETU001' }]
]) {
    test(`refuse les champs absents ou non conformes : ${nom}`, async () => {
        const { res, appels } = await connecter(body, null);
        assert.equal(res.statusCode, 400);
        assert.deepEqual(appels, []);
    });
}

for (const [nom, body] of [
    ['matricule trop long', { matricule: 'M'.repeat(31), mot_de_passe: 'MotDePasse123' }],
    ['matricule avec caractère de contrôle', { matricule: 'ETU\n001', mot_de_passe: 'MotDePasse123' }],
    ['email mal formé', { email: 'adresse-invalide', mot_de_passe: 'MotDePasse123' }],
    ['email trop long', { email: `${'a'.repeat(141)}@example.test`, mot_de_passe: 'MotDePasse123' }]
]) {
    test(`refuse un format invalide : ${nom}`, async () => {
        const { res, appels } = await connecter(body, null);
        assert.equal(res.statusCode, 400);
        assert.deepEqual(appels, []);
    });
}

test('conserve le refus d’un compte inactif', async () => {
    const { res, appels } = await connecter(
        { matricule: 'ETU001', mot_de_passe: 'MotDePasse123' },
        { id_user: 1, matricule: 'ETU001', role: 'ETUDIANT', statut_compte: 'INACTIF', mot_de_passe: hashMotDePasse }
    );

    assert.equal(res.statusCode, 401);
    assert.equal(appels.length, 1);
});

test('conserve le refus d’un rôle étudiant sur la voie email', async () => {
    const { res, appels } = await connecter(
        { email: 'etudiant@example.test', mot_de_passe: 'MotDePasse123' },
        { id_user: 1, email: 'etudiant@example.test', role: 'ETUDIANT', statut_compte: 'ACTIF', mot_de_passe: hashMotDePasse }
    );

    assert.equal(res.statusCode, 401);
    assert.deepEqual(appels, [{ methode: 'email', valeur: 'etudiant@example.test' }]);
});
