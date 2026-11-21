import { useAuth } from '../auth/authContext.js'

export default function HomePage() {
  const { user, logout } = useAuth()

  return (
    <main className="flex min-h-svh items-center justify-center bg-white px-6">
      <div className="w-full max-w-xs border border-slate-200 p-6 text-center">
        <p className="text-sm text-slate-500">Sesión iniciada como</p>
        <p className="mt-1 text-lg text-slate-900">{user.name}</p>
        <p className="mt-1 text-xs text-slate-400">
          Rol: {user.role === 'seller' ? 'vendedor' : 'comprador'}
        </p>
        <button
          type="button"
          onClick={logout}
          className="mt-6 w-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cerrar sesión
        </button>
      </div>
    </main>
  )
}
