import { useState } from 'react'
import { Link } from 'react-router-dom'
import LoginVisual from '../components/LoginVisual'
import logo from '../assets/logo.png'
import { activerCompte, demanderCodeActivation } from '../services/auth.service'

export default function ActivationPage() {
  const [matricule, setMatricule] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [confirmationMotDePasse, setConfirmationMotDePasse] = useState('')
  const [etape, setEtape] = useState(1)
  const [message, setMessage] = useState('')
  const [typeMessage, setTypeMessage] = useState('')
  const [chargement, setChargement] = useState(false)

  async function demanderCode(event) {
    event.preventDefault()
    setMessage('')
    setTypeMessage('')

    if (!matricule.trim() || matricule.trim().length > 30) {
      setTypeMessage('error')
      setMessage('Le matricule doit contenir entre 1 et 30 caractères.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 150) {
      setTypeMessage('error')
      setMessage('Veuillez saisir une adresse e-mail valide.')
      return
    }

    setChargement(true)
    try {
      const data = await demanderCodeActivation(
        matricule.trim().toUpperCase(),
        email.trim().toLowerCase(),
      )
      setTypeMessage('success')
      setMessage(data.message)
      setEtape(2)
    } catch (error) {
      setTypeMessage('error')
      setMessage(error.message || 'Impossible de demander le code d’activation.')
    } finally {
      setChargement(false)
    }
  }

  function verifierCode(event) {
    event.preventDefault()
    setMessage('')
    setTypeMessage('')

    if (!/^[0-9]{6}$/.test(code)) {
      setTypeMessage('error')
      setMessage('Le code de vérification doit contenir exactement 6 chiffres.')
      return
    }

    setEtape(3)
  }

  async function activer(event) {
    event.preventDefault()
    setMessage('')
    setTypeMessage('')

    if (motDePasse.length < 9 || !/\p{L}/u.test(motDePasse) || !/[0-9]/.test(motDePasse)) {
      setTypeMessage('error')
      setMessage('Le mot de passe doit contenir au moins 9 caractères, une lettre et un chiffre.')
      return
    }

    if (motDePasse !== confirmationMotDePasse) {
      setTypeMessage('error')
      setMessage('La confirmation du mot de passe ne correspond pas.')
      return
    }

    setChargement(true)
    try {
      const data = await activerCompte(
        matricule.trim().toUpperCase(),
        email.trim().toLowerCase(),
        code,
        motDePasse,
      )
      setTypeMessage('success')
      setMessage(data.message)
      setEtape(4)
    } catch (error) {
      setTypeMessage('error')
      setMessage(error.message || 'Impossible d’activer le compte.')
    } finally {
      setChargement(false)
    }
  }

  const indicateurEtape = etape <= 3 ? etape : 3

  return (
    <main className="login-layout recovery-layout">
      <section className="login-panel recovery-panel">
        <div className="brand-placeholder">
          <img
            className="brand-logo"
            src={logo}
            alt="École Supérieure Verechaguine A.K."
          />
        </div>

        <div className="login-content recovery-content">
          <Link className="back-link recovery-back" to="/connexion">
            ← Retour à la connexion
          </Link>

          <p className="eyebrow">Première connexion</p>
          <h1>Activer mon compte étudiant</h1>

          {etape <= 3 && (
            <div className="activation-progress" aria-label={`Étape ${indicateurEtape} sur 3`}>
              {[1, 2, 3].map((numero) => (
                <span
                  key={numero}
                  className={numero <= indicateurEtape ? 'active' : ''}
                  aria-current={numero === indicateurEtape ? 'step' : undefined}
                >
                  {numero}/3
                </span>
              ))}
            </div>
          )}

          {etape === 1 && (
            <>
              <p className="login-intro">
                Saisissez vos informations pour recevoir un code d’activation.
              </p>
              <form onSubmit={demanderCode} noValidate>
                <label htmlFor="activation-matricule">Matricule</label>
                <input
                  id="activation-matricule"
                  name="matricule"
                  value={matricule}
                  onChange={(event) => setMatricule(event.target.value)}
                  maxLength={30}
                  placeholder="Ex. ETU001"
                  autoComplete="username"
                  required
                />

                <label htmlFor="activation-email">Adresse e-mail</label>
                <input
                  id="activation-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={150}
                  placeholder="nom@exemple.com"
                  autoComplete="email"
                  required
                />

                {message && (
                  <div
                    className={`form-message ${typeMessage === 'success' ? 'success' : ''}`}
                    role={typeMessage === 'error' ? 'alert' : 'status'}
                  >
                    {message}
                  </div>
                )}

                <button className="primary-button" type="submit" disabled={chargement}>
                  {chargement ? 'Envoi...' : 'Demander un code'}
                </button>
              </form>
            </>
          )}

          {etape === 2 && (
            <>
              <p className="login-intro">
                Saisissez le code à six chiffres reçu à l’adresse indiquée.
              </p>
              <p className="code-rules">
                Le code expire après 10 minutes et devient invalide après 5 tentatives incorrectes.
                Vous pouvez demander jusqu’à 3 codes dans une fenêtre de 10 minutes.
              </p>
              <form onSubmit={verifierCode} noValidate>
                <label htmlFor="activation-code">Code à 6 chiffres</label>
                <input
                  id="activation-code"
                  name="code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="000000"
                  required
                />

                {message && (
                  <div
                    className={`form-message ${typeMessage === 'success' ? 'success' : ''}`}
                    role={typeMessage === 'error' ? 'alert' : 'status'}
                  >
                    {message}
                  </div>
                )}

                <button className="primary-button" type="submit">
                  Continuer
                </button>
              </form>
            </>
          )}

          {etape === 3 && (
            <>
              <p className="login-intro">
                Créez votre mot de passe pour terminer l’activation.
              </p>
              <form onSubmit={activer} noValidate>
                <label htmlFor="activation-password">Nouveau mot de passe</label>
                <input
                  id="activation-password"
                  name="mot_de_passe"
                  type="password"
                  value={motDePasse}
                  onChange={(event) => setMotDePasse(event.target.value)}
                  minLength={9}
                  autoComplete="new-password"
                  required
                />

                <label htmlFor="activation-password-confirmation">Confirmer le mot de passe</label>
                <input
                  id="activation-password-confirmation"
                  name="confirmation_mot_de_passe"
                  type="password"
                  value={confirmationMotDePasse}
                  onChange={(event) => setConfirmationMotDePasse(event.target.value)}
                  minLength={9}
                  autoComplete="new-password"
                  required
                />

                <p className="password-requirements">
                  <strong>Exigences du mot de passe :</strong>
                </p>
                <ul className="password-rules" aria-label="Règles du mot de passe">
                  <li className={motDePasse.length >= 9 ? 'valid' : ''}>Au moins 9 caractères</li>
                  <li className={/\p{L}/u.test(motDePasse) ? 'valid' : ''}>Au moins une lettre</li>
                  <li className={/[0-9]/.test(motDePasse) ? 'valid' : ''}>Au moins un chiffre</li>
                  <li className={confirmationMotDePasse && motDePasse === confirmationMotDePasse ? 'valid' : ''}>Les deux mots de passe correspondent</li>
                </ul>

                {message && (
                  <div
                    className={`form-message ${typeMessage === 'success' ? 'success' : ''}`}
                    role={typeMessage === 'error' ? 'alert' : 'status'}
                  >
                    {message}
                  </div>
                )}

                <button className="primary-button" type="submit" disabled={chargement}>
                  {chargement ? 'Activation...' : 'Activer le compte'}
                </button>
              </form>
            </>
          )}

          {etape === 4 && (
            <>
              <p className="login-intro">Votre compte étudiant est maintenant prêt.</p>
              <div className="form-message success" role="status">
                {message || 'Votre compte étudiant est activé.'}
              </div>
              <Link className="primary-button link-button" to="/connexion">
                Se connecter
              </Link>
            </>
          )}
        </div>
      </section>

      <LoginVisual />
    </main>
  )
}
