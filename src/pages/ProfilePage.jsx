import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import BrandLogo from '../components/store/BrandLogo.jsx'

const inputClass =
  'mt-1 w-full border border-crema-deep bg-white px-3 py-2.5 text-sm text-choco outline-none focus:border-fresa'

function Notice({ notice }) {
  if (!notice) return null
  return (
    <p
      role={notice.type === 'error' ? 'alert' : 'status'}
      className={`mt-3 border-l-2 pl-3 text-sm ${notice.type === 'error' ? 'border-fresa text-fresa-dark' : 'border-choco/40 text-choco/80'}`}
    >
      {notice.text}
    </p>
  )
}

// Datos de la propia cuenta: nombre, teléfono y contraseña.
export default function ProfilePage() {
  const { user, logout, updateProfile, updatePassword } = useAuth()
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [profileNotice, setProfileNotice] = useState(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [passwordNotice, setPasswordNotice] = useState(null)
  const [savingPassword, setSavingPassword] = useState(false)

  async function saveProfile(event) {
    event.preventDefault()
    if (!name.trim()) return setProfileNotice({ type: 'error', text: 'El nombre no puede quedar vacío.' })
    if (phone.trim() && !/^\+?[\d\s()-]{7,20}$/.test(phone.trim())) {
      return setProfileNotice({ type: 'error', text: 'Escribe un teléfono válido, por ejemplo +1 809 555 1234.' })
    }
    setSavingProfile(true)
    const result = await updateProfile({ name, phone })
    setSavingProfile(false)
    setProfileNotice(result.ok ? { type: 'ok', text: 'Datos guardados.' } : { type: 'error', text: result.error })
  }

  async function savePassword(event) {
    event.preventDefault()
    if (password.length < 6) return setPasswordNotice({ type: 'error', text: 'Mínimo 6 caracteres.' })
    if (password !== repeat) return setPasswordNotice({ type: 'error', text: 'Las dos contraseñas no coinciden.' })
    setSavingPassword(true)
    const result = await updatePassword(password)
    setSavingPassword(false)
    if (result.ok) {
      setPassword('')
      setRepeat('')
      setPasswordNotice({ type: 'ok', text: 'Contraseña cambiada.' })
    } else {
      setPasswordNotice({ type: 'error', text: result.error })
    }
  }

  return (
    <div className="min-h-svh bg-crema text-choco">
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-2.5 sm:px-6">
          <Link to="/" aria-label="Volver a la tienda">
            <BrandLogo />
          </Link>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <Link to="/mis-pedidos" className="text-choco/75 hover:text-fresa-dark">
              Mis pedidos
            </Link>
            <button type="button" onClick={logout} className="text-choco/75 hover:text-fresa-dark">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">Mi perfil</h1>
        <p className="mt-1 text-sm text-choco/75">{user.email}</p>

        <form onSubmit={saveProfile} className="mt-8 border border-crema-deep bg-white p-6">
          <h2 className="text-lg font-bold">Tus datos</h2>
          <p className="mt-1 text-sm text-choco/75">El teléfono ayuda a la tienda a contactarte si hay algún problema con tu pedido.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Nombre
              <input type="text" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-medium">
              Teléfono (opcional)
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+1 809 555 1234"
                className={inputClass}
              />
            </label>
          </div>
          <Notice notice={profileNotice} />
          <button
            type="submit"
            disabled={savingProfile}
            className="mt-4 bg-choco px-5 py-2.5 text-sm font-medium text-white hover:bg-choco-dark disabled:opacity-60"
          >
            {savingProfile ? 'Guardando…' : 'Guardar datos'}
          </button>
        </form>

        <form onSubmit={savePassword} className="mt-6 border border-crema-deep bg-white p-6">
          <h2 className="text-lg font-bold">Cambiar contraseña</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Contraseña nueva
              <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-medium">
              Repítela
              <input type="password" autoComplete="new-password" value={repeat} onChange={(event) => setRepeat(event.target.value)} className={inputClass} />
            </label>
          </div>
          <Notice notice={passwordNotice} />
          <button
            type="submit"
            disabled={savingPassword}
            className="mt-4 bg-choco px-5 py-2.5 text-sm font-medium text-white hover:bg-choco-dark disabled:opacity-60"
          >
            {savingPassword ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
        </form>
      </main>
    </div>
  )
}
