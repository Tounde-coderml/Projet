import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LoginVisual from '../components/LoginVisual'
import logo from '../assets/logo.png'
import { connecterAvecEmail, connecterAvecMatricule } from '../services/auth.service'

export default function LoginPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('matricule')
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [afficherMotDePasse, setAfficherMotDePasse] = useState(false)
  const [message, setMessage] = useState('')
  const [chargement, setChargement] = useState(false)

  function changerMode(nouveauMode) {
    setMode(nouveauMode)
    setIdentifiant('')
    setMessage('')
  }

  async function soumettre(event) {
    event.preventDefault()
    setMessage('')

    if (!identifiant.trim() || !motDePasse) {
      setMessage('Identifiants invalides.')
      return
    }

    setChargement(true)
    try {
      const data = mode === 'matricule'
        ? await connecterAvecMatricule(identifiant.trim().toUpperCase(), motDePasse)
        : await connecterAvecEmail(identifiant.trim().toLowerCase(), motDePasse)

      if (!data.token) {
        throw new Error('La réponse de connexion ne contient pas de token.')
      }

      sessionStorage.setItem('epreuve.token', data.token)
      sessionStorage.setItem('epreuve.utilisateur', JSON.stringify(data.utilisateur))

      const destinations = {
        ETUDIANT: '/etudiant',
        REPRESENTANT: '/representant',
        SUPER_ADMIN: '/admin',
      }
      navigate(destinations[data.utilisateur?.role] || '/connexion')
    } catch (error) {
      setMessage(error.message || 'La connexion a échoué.')
    } finally {
      setChargement(false)
    }
  }

  return (
    <main className="login-layout">
      <section className="login-panel">
        <div className="brand-placeholder">
          <img className="brand-logo" src={logo} alt="École Supérieure Verechaguine A.K." />
        </div>

        <div className="login-content">
          <p className="eyebrow">Espace membre</p>
          <h1>Bienvenue. Connectez-vous.</h1>
          <p className="login-intro">Accédez à votre espace selon votre profil.</p>

          <div className="mode-switch" role="tablist" aria-label="Mode de connexion">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'matricule'}
              className={mode === 'matricule' ? 'active' : ''}
              onClick={() => changerMode('matricule')}
            >
              Matricule
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'email'}
              className={mode === 'email' ? 'active' : ''}
              onClick={() => changerMode('email')}
            >
              E-mail
            </button>
          </div>

          <form onSubmit={soumettre} noValidate>
            <label htmlFor="identifiant">
              {mode === 'matricule' ? 'Matricule' : 'Adresse e-mail'}
            </label>
            <input
              id="identifiant"
              name={mode === 'matricule' ? 'matricule' : 'email'}
              type={mode === 'email' ? 'email' : 'text'}
              value={identifiant}
              onChange={(event) => setIdentifiant(event.target.value)}
              placeholder={mode === 'matricule' ? 'Ex. ETU001' : 'nom@exemple.com'}
              maxLength={mode === 'matricule' ? 30 : 150}
              autoComplete={mode === 'email' ? 'email' : 'username'}
              required
            />

            <label htmlFor="mot-de-passe">Mot de passe</label>
            <div className="password-field">
              <input
                id="mot-de-passe"
                name="mot_de_passe"
                type={afficherMotDePasse ? 'text' : 'password'}
                value={motDePasse}
                onChange={(event) => setMotDePasse(event.target.value)}
                placeholder="Votre mot de passe"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setAfficherMotDePasse((visible) => !visible)}
                aria-label={afficherMotDePasse ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {afficherMotDePasse ? 'Masquer' : 'Afficher'}
              </button>
            </div>

            {message && <div className="form-message" role="alert">{message}</div>}

            <button className="primary-button" type="submit" disabled={chargement}>
              {chargement ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <div className="login-links">
            <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
            <Link to="/activation">Activer mon compte</Link>
          </div>
        </div>
      </section>

      <LoginVisual />
    </main>
  )
}
