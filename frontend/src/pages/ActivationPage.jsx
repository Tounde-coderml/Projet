import { useState } from 'react'
import { Link } from 'react-router-dom'
import { activerCompte, demanderCodeActivation } from '../services/auth.service'

export default function ActivationPage() {
  const [matricule, setMatricule] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [etape, setEtape] = useState('demande')
  const [message, setMessage] = useState('')
  const [chargement, setChargement] = useState(false)

  async function demanderCode(event) {
    event.preventDefault()
    setMessage('')
    setChargement(true)
    try {
      const data = await demanderCodeActivation(matricule.trim().toUpperCase(), email.trim().toLowerCase())
      setMessage(data.message)
      setEtape('activation')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setChargement(false)
    }
  }

  async function activer(event) {
    event.preventDefault()
    setMessage('')

    if (!/^[0-9]{6}$/.test(code)) {
      setMessage('Le code de vérification doit contenir exactement 6 chiffres.')
      return
    }
    if (motDePasse.length < 9 || !/\p{L}/u.test(motDePasse) || !/[0-9]/.test(motDePasse)) {
      setMessage('Le mot de passe doit contenir au moins 9 caractères, une lettre et un chiffre.')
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
      setMessage(data.message)
      setEtape('termine')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setChargement(false)
    }
  }

  return (
    <main className="simple-page">
      <section className="simple-card">
        <Link className="back-link" to="/connexion">← Retour à la connexion</Link>
        <div className="brand-placeholder small">PLACEHOLDER LOGO</div>
        <p className="eyebrow">Première connexion</p>
        <h1>Activer mon compte étudiant</h1>

        {etape === 'demande' && (
          <form onSubmit={demanderCode}>
            <label htmlFor="activation-matricule">Matricule</label>
            <input id="activation-matricule" value={matricule} onChange={(event) => setMatricule(event.target.value)} maxLength={30} required />
            <label htmlFor="activation-email">Adresse e-mail</label>
            <input id="activation-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={150} required />
            {message && <div className="form-message" role="alert">{message}</div>}
            <button className="primary-button" type="submit" disabled={chargement}>{chargement ? 'Envoi...' : 'Demander un code'}</button>
          </form>
        )}

        {etape === 'activation' && (
          <form onSubmit={activer}>
            <label htmlFor="activation-code">Code à 6 chiffres</label>
            <input id="activation-code" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required />
            <label htmlFor="activation-password">Nouveau mot de passe</label>
            <input id="activation-password" type="password" value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} minLength={9} autoComplete="new-password" required />
            {message && <div className="form-message" role="status">{message}</div>}
            <button className="primary-button" type="submit" disabled={chargement}>{chargement ? 'Activation...' : 'Activer le compte'}</button>
          </form>
        )}

        {etape === 'termine' && (
          <div>
            <div className="form-message success" role="status">{message}</div>
            <Link className="primary-button link-button" to="/connexion">Se connecter</Link>
          </div>
        )}
      </section>
    </main>
  )
}
