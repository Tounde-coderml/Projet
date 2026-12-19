# Projet

## Session de travail — Connexion frontend ÉPREUVE

Cette section décrit le contrat actuellement implémenté par le backend pour permettre à l’équipe frontend de réaliser la page de connexion.

### Démarrer l’API

Depuis le dossier `backend` :

```bash
npm run dev
```

Le serveur écoute sur le port défini par `PORT` dans la configuration backend, ou sur le port `3000` par défaut.

### Endpoint de connexion

```http
POST /api/utilisateurs/connexion
Content-Type: application/json
```

La route est publique : aucun JWT n’est requis pour se connecter.

Le champ d’identification dépend du profil. Envoyer **un seul** des deux champs ci-dessous, accompagné du mot de passe :

**Étudiant ou représentant — matricule**

```json
{
  "matricule": "VOTRE_MATRICULE",
  "mot_de_passe": "votre-mot-de-passe"
}
```

**Super Administrateur — adresse e-mail**

```json
{
  "email": "administrateur@example.com",
  "mot_de_passe": "votre-mot-de-passe"
}
```

Le backend nettoie les espaces au début et à la fin du matricule ou de l’e-mail. Le matricule est limité à 30 caractères ; l’e-mail doit respecter le format attendu et ne pas dépasser 150 caractères. Le mot de passe doit être une chaîne non vide. Le frontend doit envoyer les champs avec ces noms exacts et conserver le mot de passe tel que saisi.

### Réponse en cas de succès

Code HTTP `200` :

```json
{
  "message": "Connexion réussie.",
  "token": "<JWT retourné par l’API>",
  "utilisateur": {
    "id_user": 123,
    "nom": "Nom",
    "prenom": "Prénom",
    "email": "utilisateur@example.com",
    "role": "ETUDIANT"
  }
}
```

Le JWT est signé en HS256. Sa durée dépend de `JWT_EXPIRES_IN` côté backend et vaut un jour si cette variable n’est pas définie. Le token n’est pas une chaîne vide : le frontend doit lire `data.token` dans la réponse JSON et traiter l’absence du token comme une réponse inattendue.

Les valeurs possibles du rôle sont `ETUDIANT`, `REPRESENTANT` et `SUPER_ADMIN`. Les étudiants et représentants se connectent par matricule ; le Super Administrateur se connecte par e-mail.

### Erreurs renvoyées

Les erreurs ont la forme JSON `{ "message": "..." }`.

| HTTP | Message courant | Signification |
| --- | --- | --- |
| `400` | `Identifiants invalides.` | Champ absent, vide, mal typé ou format incorrect. |
| `401` | `Identifiant ou mot de passe incorrect.` | Compte absent, mot de passe incorrect, compte inactif ou rôle non autorisé pour le mode choisi. Le backend ne distingue pas ces cas. |
| `500` | `Le service de connexion est indisponible.` | Secret JWT non configuré côté serveur. |
| `500` | `Une erreur est survenue lors de la connexion.` | Erreur serveur inattendue. |

Ne pas afficher de message différent selon que le matricule ou l’e-mail existe. Afficher le message fourni par l’API lorsqu’il est disponible, avec un message générique de secours en cas d’erreur réseau.

### Exemple d’appel React

```js
async function connecter({ matricule, email, mot_de_passe }) {
  const identification = email
    ? { email }
    : { matricule };

  const response = await fetch(
    `${API_BASE_URL}/api/utilisateurs/connexion`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...identification, mot_de_passe })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'La connexion a échoué.');
  }

  if (!data.token) {
    throw new Error('La réponse de connexion ne contient pas de token.');
  }

  return data;
}
```

`API_BASE_URL` doit correspondre à l’adresse du backend selon l’environnement frontend. L’exemple choisit le mode administrateur si `email` est fourni ; l’interface peut plutôt envoyer explicitement le champ adapté au profil sélectionné.

### Utiliser le JWT après la connexion

Pour les endpoints protégés, transmettre le token dans l’en-tête :

```http
Authorization: Bearer <JWT>
```

Le middleware backend vérifie la signature HS256, l’expiration, l’existence de l’utilisateur et son statut `ACTIF` en base à chaque requête protégée. Une session ne doit donc pas être considérée comme valide après un `401` ou un `403` renvoyé par une route protégée. Le backend ne définit pas de stratégie de stockage frontend : choisir le stockage selon les exigences de sécurité du frontend et éviter d’exposer le token dans les journaux.

Après succès, le frontend peut orienter l’utilisateur selon `utilisateur.role`. Le backend ne renvoie pas de tableau de bord ni de permissions détaillées dans la réponse de connexion.
Après succès, le frontend peut orienter l’utilisateur selon `utilisateur.role`. Le backend ne renvoie pas de tableau de bord ni de permissions détaillées dans la réponse de connexion.

### Récupération du mot de passe par e-mail

La récupération utilise exclusivement l’adresse e-mail du compte. Le matricule n’est pas accepté par ces endpoints.

Demander un code :

```http
POST /api/utilisateurs/mot-de-passe/demander-code
Content-Type: application/json
```

```json
{
  "email": "utilisateur@example.com"
}
```

La réponse est volontairement identique, que le compte existe ou non :

```json
{
  "message": "Si un compte correspond à cette adresse e-mail, un code sera envoyé."
}
```

Réinitialiser le mot de passe :

```http
POST /api/utilisateurs/mot-de-passe/reinitialiser
Content-Type: application/json
```

```json
{
  "email": "utilisateur@example.com",
  "code": "000042",
  "nouveau_mot_de_passe": "Nouveau123"
}
```

Le code est une chaîne de six chiffres, valable 10 minutes, à usage unique et invalidé après 5 tentatives incorrectes. Une demande de code est limitée à 3 par fenêtre de 10 minutes. Le mot de passe doit contenir au moins 9 caractères, une lettre et un chiffre. Le matricule associé à l’adresse est utilisé uniquement en interne pour retrouver et vérifier la demande de code.
