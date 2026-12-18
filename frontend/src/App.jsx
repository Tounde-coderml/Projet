import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import ActivationPage from './pages/ActivationPage'
import LoginPage from './pages/LoginPage'
import RecoveryPage from './pages/RecoveryPage'
import RolePlaceholderPage from './pages/RolePlaceholderPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/connexion" replace />} />
        <Route path="/connexion" element={<LoginPage />} />
        <Route path="/activation" element={<ActivationPage />} />
        <Route path="/mot-de-passe-oublie" element={<RecoveryPage />} />
        <Route path="/etudiant" element={<RolePlaceholderPage role="étudiant" title="Espace étudiant" />} />
        <Route path="/representant" element={<RolePlaceholderPage role="représentant" title="Espace représentant" />} />
        <Route path="/admin" element={<RolePlaceholderPage role="administrateur" title="Espace administration" />} />
        <Route path="*" element={<Navigate to="/connexion" replace />} />
       
      </Routes>
    </BrowserRouter>
  )
}

export default App
