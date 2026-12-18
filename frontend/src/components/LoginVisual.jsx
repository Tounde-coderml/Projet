import { useEffect, useState } from 'react'

const photos = [
  {
    src: '/images/esgcvak.jpg',
    alt: 'Campus de l’École Supérieure Verechaguine A.K.',
    kicker: 'Bibliothèque numérique d’épreuves',
    titre: 'Bienvenue sur Academia',
    description: 'Retrouvez rapidement les sujets dont vous avez besoin.',
  },
  {
    src: '/images/gc.jpeg',
    alt: 'Vie universitaire à l’École Supérieure Verechaguine A.K.',
    kicker: 'Partagez les connaissances',
    titre: 'Une plateforme pour déposer et consulter les épreuves',
    description: 'Partagez vos documents et enrichissez la bibliothèque universitaire.',
  },
  {
    src: '/images/gi.png',
    alt: 'Étudiant sur le campus de l’école',
    kicker: 'Réussissez vos examens',
    titre: 'Préparez-vous avec les bonnes ressources',
    description: 'Préparez-vous avec les ressources mises à disposition par votre établissement.',
  },
  {
    src: '/images/gt.png',
    alt: 'Présentation institutionnelle de l’école',
    kicker: 'Tous vos documents au même endroit',
    titre: 'Accédez facilement aux épreuves',
    description: 'Recherchez, consultez et téléchargez les épreuves en toute simplicité.',
  },
]

export default function LoginVisual() {
  const [photoActive, setPhotoActive] = useState(0)
  const [pause, setPause] = useState(false)

  useEffect(() => {
    if (pause) return undefined

    const interval = window.setInterval(() => {
      setPhotoActive((index) => (index + 1) % photos.length)
    }, 3000)

    return () => window.clearInterval(interval)
  }, [pause])

  return (
    <aside
      className="login-visual"
      aria-label="Galerie institutionnelle"
      onMouseEnter={() => setPause(true)}
      onMouseLeave={() => setPause(false)}
      onFocus={() => setPause(true)}
      onBlur={() => setPause(false)}
    >
      <div
        className="visual-track"
        style={{ transform: `translateX(-${photoActive * 100}%)` }}
        aria-live="polite"
      >
        {photos.map((photo) => (
          <img
            className="visual-photo"
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
          />
        ))}
      </div>

      <div className="visual-overlay" key={photos[photoActive].src}>
        <span className="visual-kicker">{photos[photoActive].kicker}</span>
        <h2>{photos[photoActive].titre}</h2>
        <p>{photos[photoActive].description}</p>
      </div>

      <div className="visual-dots" aria-label="Choisir une photo">
        {photos.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            className={index === photoActive ? 'active' : ''}
            aria-label={`Afficher la photo ${index + 1}`}
            aria-current={index === photoActive ? 'true' : undefined}
            onClick={() => setPhotoActive(index)}
          />
        ))}
      </div>
    </aside>
  )
}
