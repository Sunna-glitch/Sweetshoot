import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/authContext.js'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { WaveTransitionProvider } from './components/WaveTransition.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

function RootRoute() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <HomePage />
  }

  return <Navigate to="/login" replace />
}

export default function App() {
  return (
    <WaveTransitionProvider>
      <div className="relative z-10">
        <Routes>
          <Route path="/" element={<RootRoute />} />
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
