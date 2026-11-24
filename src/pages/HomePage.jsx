import { useAuth } from '../auth/authContext.js'
import Logo from '../components/Logo.jsx'

export default function HomePage() {
  const { user, logout } = useAuth()
  const isSeller = user.role === 'seller'

  return (
    <div className="min-h-svh border-t-4 border-pink-strong bg-cream">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Logo className="h-10 w-auto" />
          <button
            type="button"
            onClick={logout}
            className="text-sm text-muted transition-colors hover:text-pink-strong"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-14">
        <p className="text-sm text-muted">
          {isSeller ? 'Vendedor' : 'Comprador'}
          {user.email && (
            <>
              <span className="mx-2 text-line">/</span>
              {user.email}
            </>
          )}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Hola, {user.name}<span className="text-red">.</span>
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
          {isSeller
            ? 'Aquí verás los pedidos que entren y podrás marcarlos como listos.'
            : 'Aquí verás el menú de comida y pines para hacer tu reserva.'}
        </p>
      </main>
    </div>
  )
}
