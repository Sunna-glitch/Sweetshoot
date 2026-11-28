import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/authContext.js'
import CartProvider from './cart/CartProvider.jsx'
import CatalogProvider from './catalog/CatalogProvider.jsx'
import LoadingScreen from './components/LoadingScreen.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { WaveTransitionProvider } from './components/WaveTransition.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

// Páginas que no se necesitan al entrar: se descargan solo cuando se abren.
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const OrdersPage = lazy(() => import('./pages/OrdersPage.jsx'))
const MyOrdersPage = lazy(() => import('./pages/MyOrdersPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const NewPasswordPage = lazy(() => import('./pages/NewPasswordPage.jsx'))
const RecoverPasswordPage = lazy(() => import('./pages/RecoverPasswordPage.jsx'))

function RootRoute() {
  const { isAuthenticated, user, loading } = useAuth()

  if (loading) {
    return <LoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (user.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  if (user.role === 'seller') {
    return <Navigate to="/pedidos" replace />
  }

  return <HomePage />
}

// Solo deja pasar a los roles indicados; al resto lo manda al inicio.
function RoleRoute({ roles, children }) {
  const { user } = useAuth()

  return (
    <ProtectedRoute>
      {roles.includes(user?.role) ? children : <Navigate to="/" replace />}
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <CatalogProvider>
      <CartProvider>
        <WaveTransitionProvider>
          <div className="relative z-10">
            <Suspense fallback={<LoadingScreen />}>
            <Routes>
              <Route path="/" element={<RootRoute />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/registro" element={<RegisterPage />} />
              <Route path="/recuperar" element={<RecoverPasswordPage />} />
              <Route path="/nueva-contrasena" element={<NewPasswordPage />} />
              <Route
                path="/perfil"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <RoleRoute roles={['admin']}>
                    <AdminPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/pedidos"
                element={
                  <RoleRoute roles={['seller', 'admin']}>
                    <OrdersPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/mis-pedidos"
                element={
                  <ProtectedRoute>
                    <MyOrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tienda"
                element={
                  <ProtectedRoute>
                    <HomePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/home" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </div>
        </WaveTransitionProvider>
      </CartProvider>
    </CatalogProvider>
  )
}
