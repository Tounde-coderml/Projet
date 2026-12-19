const assert = require('node:assert/strict');
const test = require('node:test');

const appelsModele = [];
let compteRecuperation = null;
const utilisateurModelPath = require.resolve('../src/models/utilisateur.model');
const controleurPath = require.resolve('../src/controllers/utilisateur.controller');

require.cache[utilisateurModelPath] = {
    id: utilisateurModelPath,
    filename: utilisateurModelPath,
    loaded: true,
    exports: new Proxy({}, {
        get(_target, nom) {
            return async (...args) => {
                appelsModele.push({ nom, args });
                if (nom === 'trouverCompteRecuperationParEmail') {
                    return compteRecuperation;
                }
                if (nom === 'verifierCodeDemande') {
                    return { status: 'CODE_INVALIDE' };
                }
                throw new Error(`Appel inattendu au modèle : ${String(nom)}`);
            };
        }
    })
};

delete require.cache[controleurPath];
const utilisateurController = require('../src/controllers/utilisateur.controller');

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

const codesInvalides = [
    123456,
    '12345',
    '1234567',
    '123 456',
    ' 123456',
    '123456 ',
    '12a456'
];

test('refuse une demande de récupération avec matricule seul', async () => {
    appelsModele.length = 0;
    const res = creerReponse();

    await utilisateurController.demanderCodeRecuperation({
        body: { matricule: 'ETU001' }
    }, res);

    assert.equal(res.statusCode, 400);
    assert.equal(appelsModele.length, 0);
});

test('accepte une demande par e-mail avec une réponse neutre', async () => {
    appelsModele.length = 0;
    const res = creerReponse();

    await utilisateurController.demanderCodeRecuperation({
        body: { email: 'inconnu@example.test' }
    }, res);

    assert.equal(res.statusCode, 202);
    assert.equal(
        res.body.message,
        'Si un compte correspond à cette adresse e-mail, un code sera envoyé.'
    );
    assert.equal(appelsModele[0].nom, 'trouverCompteRecuperationParEmail');
    assert.deepEqual(appelsModele[0].args, ['inconnu@example.test']);
});

test('refuse une réinitialisation avec matricule seul', async () => {
    appelsModele.length = 0;
    const res = creerReponse();

    await utilisateurController.reinitialiserMotDePasse({
        body: {
            matricule: 'ETU001',
            code: '000042',
            nouveau_mot_de_passe: 'Nouveau123'
        }
    }, res);

    assert.equal(res.statusCode, 400);
    assert.equal(appelsModele.length, 0);
});

for (const code of codesInvalides) {
    test(`refuse le code d'activation mal formé ${JSON.stringify(code)}`, async () => {
        const nombreAppels = appelsModele.length;
        const res = creerReponse();

        await utilisateurController.activerEtudiant({
            body: {
                matricule: 'ETU001',
                email: 'etudiant@example.test',
                code,
                mot_de_passe: 'Motdepasse123'
            }
        }, res);

        assert.equal(res.statusCode, 400);
        assert.match(res.body.message, /exactement 6 chiffres/);
        assert.equal(appelsModele.length, nombreAppels);
    });

    test(`refuse le code de récupération mal formé ${JSON.stringify(code)}`, async () => {
        const nombreAppels = appelsModele.length;
        const res = creerReponse();

        await utilisateurController.reinitialiserMotDePasse({
            body: {
                email: 'etudiant@example.test',
                code,
                nouveau_mot_de_passe: 'Nouveau123'
            }
        }, res);

        assert.equal(res.statusCode, 400);
        assert.match(res.body.message, /exactement 6 chiffres/);
        assert.equal(appelsModele.length, nombreAppels);
    });
}

test('accepte la forme chaîne avec zéro initial et transmet la vérification', async () => {
    const secretOriginal = process.env.VERIFICATION_CODE_SECRET;
    process.env.VERIFICATION_CODE_SECRET = 'a'.repeat(32);

    try {
        compteRecuperation = {
            matricule: 'ETU001',
            email: 'etudiant@example.test',
            role: 'ETUDIANT'
        };
        const resActivation = creerReponse();
        await utilisateurController.activerEtudiant({
            body: {
                matricule: 'ETU001',
                email: 'etudiant@example.test',
                code: '000042',
                mot_de_passe: 'Motdepasse123'
            }
        }, resActivation);

        assert.equal(resActivation.statusCode, 400);
        assert.equal(appelsModele.at(-1).nom, 'verifierCodeDemande');
        assert.equal(appelsModele.at(-1).args[0].typeVerification, 'ACTIVATION');

        const resRecuperation = creerReponse();
        await utilisateurController.reinitialiserMotDePasse({
            body: {
                email: 'etudiant@example.test',
                code: '000042',
                nouveau_mot_de_passe: 'Nouveau123'
            }
        }, resRecuperation);

        assert.equal(resRecuperation.statusCode, 400);
        assert.equal(appelsModele.at(-1).nom, 'verifierCodeDemande');
        assert.equal(appelsModele.at(-1).args[0].typeVerification, 'RECUPERATION');
        assert.equal(appelsModele.at(-1).args[0].matricule, 'ETU001');
        assert.equal(appelsModele.at(-1).args[0].email, 'etudiant@example.test');
    } finally {
        compteRecuperation = null;
        if (secretOriginal === undefined) {
            delete process.env.VERIFICATION_CODE_SECRET;
        } else {
            process.env.VERIFICATION_CODE_SECRET = secretOriginal;
        }
    }
});
