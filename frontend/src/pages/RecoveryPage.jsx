import { useState } from 'react'
import { Link } from 'react-router-dom'
import LoginVisual from '../components/LoginVisual'
import logo from '../assets/logo.png'
import { demanderCodeRecuperation, reinitialiserMotDePasse } from '../services/auth.service'

export default function RecoveryPage() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [confirmationMotDePasse, setConfirmationMotDePasse] = useState('')
  const [etape, setEtape] = useState('demande')
  const [message, setMessage] = useState('')
  const [typeMessage, setTypeMessage] = useState('')
  const [chargement, setChargement] = useState(false)

  async function demanderCode(event) {
    event.preventDefault()
    setMessage('')
    setTypeMessage('')

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 150) {
      setTypeMessage('error')
      setMessage('Veuillez saisir une adresse e-mail valide (150 caractères maximum).')
      return
    }

    setChargement(true)
    try {
      const data = await demanderCodeRecuperation(email.trim().toLowerCase())
      setTypeMessage('success')
      setMessage(data.message)
      setEtape('reinitialisation')
    } catch (error) {
      setTypeMessage('error')
      setMessage(error.message || 'Impossible de demander le code de récupération.')
    } finally {
      setChargement(false)
    }
  }

  async function reinitialiser(event) {
    event.preventDefault()
    setMessage('')
    setTypeMessage('')

    if (!/^[0-9]{6}$/.test(code)) {
      setTypeMessage('error')
      setMessage('Le code de vérification doit contenir exactement 6 chiffres.')
      return
    }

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
      const data = await reinitialiserMotDePasse(
        email.trim().toLowerCase(),
        code,
        motDePasse,
      )
      setTypeMessage('success')
      setMessage(data.message)
      setEtape('termine')
    } catch (error) {
      setTypeMessage('error')
      setMessage(error.message || 'Impossible de réinitialiser le mot de passe.')
    } finally {
      setChargement(false)
    }
  }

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
            Retour à la connexion
          </Link>
          <p className="eyebrow">Sécurité du compte</p>
          <h1>Mot de passe oublié</h1>

          {etape === 'demande' && (
            <>
              <p className="login-intro">
                Saisissez l’adresse e-mail associée à votre compte pour recevoir un code de récupération.
              </p>
              <form onSubmit={demanderCode} noValidate>
                <label htmlFor="recovery-email">Adresse e-mail</label>
                <input
                  id="recovery-email"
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
                  {chargement ? 'Envoi...' : 'Recevoir un code'}
                </button>
              </form>
            </>
          )}

          {etape === 'reinitialisation' && (
            <>
              <p className="login-intro">
                Saisissez le code envoyé à {email.trim().toLowerCase()} puis choisissez votre nouveau mot de passe.
              </p>
              <form onSubmit={reinitialiser} noValidate>
                <label htmlFor="recovery-code">Code à 6 chiffres</label>
                <input
                  id="recovery-code"
                  name="code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="000000"
                  required
                />

                <label htmlFor="recovery-password">Nouveau mot de passe</label>
                <input
                  id="recovery-password"
                  name="nouveau_mot_de_passe"
                  type="password"
                  value={motDePasse}
                  onChange={(event) => setMotDePasse(event.target.value)}
                  minLength={9}
                  autoComplete="new-password"
                  required
                />

                <label htmlFor="recovery-password-confirmation">Confirmer le mot de passe</label>
                <input
                  id="recovery-password-confirmation"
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
                <p className="code-rules">
                  Le code expire après 10 minutes et devient invalide après 5 tentatives incorrectes.
                </p>

                {message && (
                  <div
                    className={`form-message ${typeMessage === 'success' ? 'success' : ''}`}
                    role={typeMessage === 'error' ? 'alert' : 'status'}
                  >
                    {message}
                  </div>
                )}

                <button className="primary-button" type="submit" disabled={chargement}>
                  {chargement ? 'Réinitialisation...' : 'Réinitialiser'}
                </button>
              </form>
            </>
          )}

          {etape === 'termine' && (
            <>
              <p className="login-intro">
                Votre demande de réinitialisation est terminée.
              </p>
              <div className="form-message success" role="status">{message}</div>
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
