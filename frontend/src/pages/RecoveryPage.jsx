import { useState } from 'react'
import { Link } from 'react-router-dom'
import { demanderCodeRecuperation, reinitialiserMotDePasse } from '../services/auth.service'

export default function RecoveryPage() {
  const [matricule, setMatricule] = useState('')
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
      const data = await demanderCodeRecuperation(matricule.trim().toUpperCase())
      setMessage(data.message)
      setEtape('reinitialisation')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setChargement(false)
    }
  }

  async function reinitialiser(event) {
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
      const data = await reinitialiserMotDePasse(
        matricule.trim().toUpperCase(),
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
        <p className="eyebrow">Sécurité du compte</p>
        <h1>Mot de passe oublié</h1>

        {etape === 'demande' && (
          <form onSubmit={demanderCode}>
            <label htmlFor="recovery-matricule">Matricule</label>
            <input id="recovery-matricule" value={matricule} onChange={(event) => setMatricule(event.target.value)} maxLength={30} required />
            {message && <div className="form-message" role="status">{message}</div>}
            <button className="primary-button" type="submit" disabled={chargement}>{chargement ? 'Envoi...' : 'Recevoir un code'}</button>
          </form>
        )}

        {etape === 'reinitialisation' && (
          <form onSubmit={reinitialiser}>
            <label htmlFor="recovery-code">Code à 6 chiffres</label>
            <input id="recovery-code" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required />
            <label htmlFor="recovery-password">Nouveau mot de passe</label>
            <input id="recovery-password" type="password" value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} minLength={9} autoComplete="new-password" required />
            {message && <div className="form-message" role="status">{message}</div>}
            <button className="primary-button" type="submit" disabled={chargement}>{chargement ? 'Réinitialisation...' : 'Réinitialiser'}</button>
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
