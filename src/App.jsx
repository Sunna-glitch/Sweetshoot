import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/authContext.js'
import AuthBackground from './components/AuthBackground.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { WaveTransitionProvider } from './components/WaveTransition.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import WelcomePage from './pages/WelcomePage.jsx'

function RootRoute() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <HomePage />
  }

  return <WelcomePage />
}

export default function App() {
  return (
    <WaveTransitionProvider>
      <div className="fixed inset-0 z-0">
        <AuthBackground />
      </div>

      <div className="relative z-10">
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </WaveTransitionProvider>
  )
}
