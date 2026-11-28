import { Link } from 'react-router-dom'

export default function RolePlaceholderPage({ role, title }) {
  const sessionUser = sessionStorage.getItem('epreuve.utilisateur')
  let utilisateur = null
  try {
    utilisateur = sessionUser ? JSON.parse(sessionUser) : null
  } catch {
    utilisateur = null
  }

  return (
    <main className="simple-page">
      <section className="simple-card role-card">
        <div className="brand-placeholder small">PLACEHOLDER LOGO</div>
        <p className="eyebrow">Accès {role}</p>
        <h1>{title}</h1>
        {utilisateur && <p>Bonjour {utilisateur.prenom} {utilisateur.nom}.</p>}
        <div className="placeholder-module">Module à prototyper</div>
        <Link className="back-link" to="/connexion">Retour à la connexion</Link>
      </section>
    </main>
  )
}
