const API_BASE_URL = import.meta.env.API_BASE_URL

async function appelerApi(path, body) {
  if (!API_BASE_URL) {
    throw new Error('API_BASE_URL n’est pas configurée.')
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Impossible de joindre le serveur. Vérifiez votre connexion.')
  }

  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    throw new Error(data.message || 'Une erreur est survenue.')
  }

  return data
}

export function connecterAvecMatricule(matricule, motDePasse) {
  return appelerApi('/api/utilisateurs/connexion', {
    matricule,
    mot_de_passe: motDePasse,
  })
}

export function connecterAvecEmail(email, motDePasse) {
  return appelerApi('/api/utilisateurs/connexion', {
    email,
    mot_de_passe: motDePasse,
  })
}

export function demanderCodeActivation(matricule, email) {
  return appelerApi('/api/utilisateurs/activation/demander-code', { matricule, email })
}

export function activerCompte(matricule, email, code, motDePasse) {
  return appelerApi('/api/utilisateurs/activation/activer', {
    matricule,
    email,
    code,
    mot_de_passe: motDePasse,
  })
}

export function demanderCodeRecuperation(matricule) {
  return appelerApi('/api/utilisateurs/mot-de-passe/demander-code', { matricule })
}

export function reinitialiserMotDePasse(matricule, code, nouveauMotDePasse) {
  return appelerApi('/api/utilisateurs/mot-de-passe/reinitialiser', {
    matricule,
    code,
    nouveau_mot_de_passe: nouveauMotDePasse,
  })
}
