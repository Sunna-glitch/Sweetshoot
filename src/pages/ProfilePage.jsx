import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ROLE_LABELS } from '../admin/roles.js'
import { useAuth } from '../auth/authContext.js'
import BrandLogo from '../components/store/BrandLogo.jsx'
import ChocolateWave from '../components/ChocolateWave.jsx'
import PasswordToggle from '../components/PasswordToggle.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useTheme } from '../theme/themeContext.js'
import { prepareImage } from '../utils/image.js'

const inputClass =
  'mt-1 w-full border border-crema-deep bg-white px-3 py-2.5 text-sm text-choco outline-none transition-colors focus:border-fresa'

const card = 'border border-crema-deep bg-white p-6 shadow-sm transition-shadow hover:shadow-md'
const btnPrimary =
  'bg-choco px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-choco-dark disabled:opacity-60'
const btnGhost =
  'border border-choco px-5 py-2.5 text-sm font-medium transition-colors hover:bg-choco hover:text-white disabled:opacity-60'

const ICONS = {
  perfil: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </svg>
  ),
  foto: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  ),
  apariencia: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-2 0-1.6-1.5-2-1.5-3.2 0-.9.7-1.3 1.6-1.3H16a5 5 0 0 0 5-5c0-3.6-4-6.5-9-6.5Z" />
      <circle cx="7.5" cy="12.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="10" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="8" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
}

const TABS = [
  { id: 'perfil', label: 'Mi Perfil' },
  { id: 'foto', label: 'Foto de perfil' },
  { id: 'apariencia', label: 'Apariencia' },
]

function CardTitle({ icon, title, text }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-fresa/10 text-fresa-dark">
        {icon}
      </span>
      <div>
        <h2 className="text-lg font-bold leading-6">{title}</h2>
        {text && <p className="mt-1 text-sm leading-relaxed text-choco/75">{text}</p>}
      </div>
    </div>
  )
}

function Notice({ notice }) {
  if (!notice) return null
  return (
    <p
      role={notice.type === 'error' ? 'alert' : 'status'}
      className={`fade-in mt-4 border-l-2 pl-3 text-sm ${notice.type === 'error' ? 'border-fresa text-fresa-dark' : 'border-choco/40 text-choco/80'}`}
    >
      {notice.text}
    </p>
  )
}

// Configuración de la cuenta: datos, foto, contraseña y apariencia.
export default function ProfilePage() {
  const { user, logout, updateProfile, updatePassword, updatePhoto } = useAuth()
  const { dark, setDark, background, saveBackground } = useTheme()
  const [tab, setTab] = useState('perfil')
  const activeIndex = TABS.findIndex((item) => item.id === tab)

  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [profileNotice, setProfileNotice] = useState(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showRepeat, setShowRepeat] = useState(false)
  const [passwordNotice, setPasswordNotice] = useState(null)
  const [savingPassword, setSavingPassword] = useState(false)

  const [photoNotice, setPhotoNotice] = useState(null)
  const [savingPhoto, setSavingPhoto] = useState(false)
  const [backgroundNotice, setBackgroundNotice] = useState(null)
  const photoInput = useRef(null)
  const backgroundInput = useRef(null)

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

  async function pickPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setSavingPhoto(true)
    setPhotoNotice(null)
    try {
      const { blob } = await prepareImage(file, 512, 0.85)
      const result = await updatePhoto(blob)
      setPhotoNotice(
        result.ok ? { type: 'ok', text: 'Foto actualizada.' } : { type: 'error', text: result.error },
      )
    } catch (error) {
      setPhotoNotice({ type: 'error', text: error.message })
    } finally {
      setSavingPhoto(false)
    }
  }

  async function removePhoto() {
    setSavingPhoto(true)
    setPhotoNotice(null)
    const result = await updatePhoto(null)
    setSavingPhoto(false)
    setPhotoNotice(
      result.ok ? { type: 'ok', text: 'Foto eliminada.' } : { type: 'error', text: result.error },
    )
  }

  // Fondo de prueba: se guarda en este navegador, sin tocar Supabase.
  async function pickBackground(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBackgroundNotice(null)
    try {
      const { blob } = await prepareImage(file, 1600, 0.75)
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
        reader.readAsDataURL(blob)
      })
      const result = saveBackground(dataUrl)
      setBackgroundNotice(
        result.ok
          ? { type: 'ok', text: 'Fondo aplicado en este navegador (prueba).' }
          : { type: 'error', text: result.error },
      )
    } catch (error) {
      setBackgroundNotice({ type: 'error', text: error.message })
    }
  }

  return (
    <div className="min-h-svh bg-crema text-choco" data-theme={dark ? 'dark' : undefined}>
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-2.5 sm:px-6">
          <Link to="/" aria-label="Volver a la tienda">
            <BrandLogo />
          </Link>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <Link to="/mis-pedidos" className="text-choco/75 transition-colors hover:text-fresa-dark">
              Mis pedidos
            </Link>
            <button type="button" onClick={logout} className="text-choco/75 transition-colors hover:text-fresa-dark">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6">
        {/* Portada */}
        <section className="config-entrada relative overflow-hidden bg-choco text-white shadow-md">
          <div aria-hidden="true" className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10" />
          <div aria-hidden="true" className="absolute right-24 top-24 h-24 w-24 rounded-full bg-fresa/30" />
          <div aria-hidden="true" className="absolute -left-10 bottom-16 h-32 w-32 rounded-full bg-frosting/20" />

          <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <UserAvatar user={user} size="h-24 w-24" className="ring-4 ring-white/30 shadow-lg" />

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-frosting">
                Bienvenido, {user.name.split(' ')[0]}
              </p>
              <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">Configuración</h1>
              <p className="mt-2 truncate text-sm text-crema">{user.email}</p>
              <span className="mt-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                {ROLE_LABELS[user.role] ?? 'Cliente'}
              </span>
            </div>

            <div className="flex shrink-0 gap-3 sm:flex-col">
              <Link
                to="/mis-pedidos"
                className="border border-white/30 px-4 py-2 text-center text-sm font-medium transition-colors hover:bg-white/15"
              >
                Mis pedidos
              </Link>
              <Link
                to="/"
                className="border border-white/30 px-4 py-2 text-center text-sm font-medium transition-colors hover:bg-white/15"
              >
                Volver a la tienda
              </Link>
            </div>
          </div>

          <div className="relative h-10 overflow-hidden">
            <ChocolateWave className="absolute inset-0" />
          </div>
        </section>

        {/* Pestañas */}
        <nav aria-label="Secciones de configuración" className="config-entrada relative mt-6" style={{ animationDelay: '80ms' }}>
          <div className="relative flex border border-crema-deep bg-white p-1 shadow-sm">
            <span
              aria-hidden="true"
              className="absolute inset-y-1 left-1 bg-choco transition-transform duration-300 ease-out"
              style={{ width: `calc((100% - 0.5rem) / ${TABS.length})`, transform: `translateX(${activeIndex * 100}%)` }}
            />
            {TABS.map((item) => {
              const active = item.id === tab
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative z-10 flex flex-1 items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                    active ? 'text-white' : 'text-choco/70 hover:text-choco'
                  }`}
                >
                  {ICONS[item.id]}
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              )
            })}
          </div>
        </nav>

        {/* Contenido de la pestaña */}
        <div key={tab} className="config-entrada mt-6 space-y-6" style={{ animationDelay: '120ms' }}>
          {tab === 'perfil' && (
            <>
              <form onSubmit={saveProfile} className={card}>
                <CardTitle
                  icon={ICONS.perfil}
                  title="Tus datos"
                  text="El teléfono ayuda a la tienda a contactarte si hay algún problema con tu pedido."
                />
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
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
                <button type="submit" disabled={savingProfile} className={`${btnPrimary} mt-5`}>
                  {savingProfile ? 'Guardando…' : 'Guardar datos'}
                </button>
              </form>

              <form onSubmit={savePassword} className={`${card} config-entrada`} style={{ animationDelay: '90ms' }}>
                <CardTitle
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                      <rect x="4" y="10" width="16" height="10" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                  }
                  title="Cambiar contraseña"
                  text="Usa al menos 6 caracteres y no repitas la que ya tienes."
                />
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Contraseña nueva
                    <span className="relative block">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className={`${inputClass} pr-10`}
                      />
                      <PasswordToggle visible={showPassword} onToggle={setShowPassword} />
                    </span>
                  </label>
                  <label className="block text-sm font-medium">
                    Repítela
                    <span className="relative block">
                      <input
                        type={showRepeat ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={repeat}
                        onChange={(event) => setRepeat(event.target.value)}
                        className={`${inputClass} pr-10`}
                      />
                      <PasswordToggle visible={showRepeat} onToggle={setShowRepeat} />
                    </span>
                  </label>
                </div>
                <Notice notice={passwordNotice} />
                <button type="submit" disabled={savingPassword} className={`${btnPrimary} mt-5`}>
                  {savingPassword ? 'Guardando…' : 'Cambiar contraseña'}
                </button>
              </form>
            </>
          )}

          {tab === 'foto' && (
            <section className={card}>
              <CardTitle
                icon={ICONS.foto}
                title="Foto de perfil"
                text="Aparece en tu menú de la tienda. Se recorta en círculo y se reduce para cargar rápido."
              />

              <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                <UserAvatar
                  key={user.photo || 'sin-foto'}
                  user={user}
                  size="h-32 w-32"
                  className="config-pop ring-4 ring-crema shadow-lg"
                />

                <div className="w-full flex-1 space-y-4">
                  <div className="flex flex-wrap gap-3">
                    <input ref={photoInput} type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
                    <button
                      type="button"
                      disabled={savingPhoto}
                      onClick={() => photoInput.current?.click()}
                      className={btnPrimary}
                    >
                      {savingPhoto ? 'Subiendo…' : user.photo ? 'Cambiar foto' : 'Subir foto'}
                    </button>
                    {user.photo && (
                      <button type="button" disabled={savingPhoto} onClick={removePhoto} className={btnGhost}>
                        Quitar foto
                      </button>
                    )}
                  </div>

                  <ul className="space-y-1.5 text-sm text-choco/75">
                    <li>· Se aceptan JPG, PNG o WEBP.</li>
                    <li>· Se recorta en círculo automáticamente.</li>
                    <li>· Si no subes foto, se muestran tus iniciales.</li>
                  </ul>

                  <div className="overflow-hidden border border-crema-deep bg-crema">
                    <p className="border-b border-crema-deep px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-choco/70">
                      Así se ve en la tienda
                    </p>
                    <div className="flex items-center gap-3 px-3 py-3">
                      <BrandLogo />
                      <div className="ml-auto flex items-center gap-2">
                        <span className="text-sm font-medium">{user.name}</span>
                        <UserAvatar user={user} size="h-8 w-8" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <Notice notice={photoNotice} />
            </section>
          )}

          {tab === 'apariencia' && (
            <>
              <section className={card}>
                <CardTitle
                  icon={ICONS.apariencia}
                  title="Modo oscuro"
                  text="Los fondos pasan a color chocolate. Se guarda en este navegador."
                />

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {[false, true].map((isDark) => (
                    <button
                      key={String(isDark)}
                      type="button"
                      onClick={() => setDark(isDark)}
                      aria-pressed={dark === isDark}
                      className={`group border p-4 text-left transition-all ${
                        dark === isDark
                          ? 'border-fresa shadow-md ring-2 ring-fresa/25'
                          : 'border-crema-deep hover:border-choco/50'
                      }`}
                    >
                      <div className="h-20 w-full overflow-hidden border border-crema-deep bg-crema">
                        <div className={isDark ? 'h-3' : 'h-3 bg-white'} />
                        <div className={`px-3 py-2 ${isDark ? 'bg-[#462c22]' : 'bg-crema'}`}>
                          <div className={`h-2 w-2/3 ${isDark ? 'bg-[#f6e7d5]' : 'bg-choco/70'}`} />
                          <div className={`mt-1.5 h-2 w-1/3 ${isDark ? 'bg-[#f6e7d5]/70' : 'bg-choco/40'}`} />
                        </div>
                      </div>
                      <p className="mt-3 flex items-center gap-2 text-sm font-semibold">
                        {isDark ? 'Oscuro (chocolate)' : 'Claro (crema)'}
                        <span
                          className={`h-2 w-2 rounded-full transition-colors ${
                            dark === isDark ? 'bg-fresa' : 'bg-transparent'
                          }`}
                        />
                      </p>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={dark}
                  onClick={() => setDark(!dark)}
                  className="mt-5 flex items-center gap-3 text-sm font-medium"
                >
                  <span
                    aria-hidden="true"
                    className={`relative block h-6 w-11 rounded-full transition-colors ${dark ? 'bg-choco' : 'bg-crema-deep'}`}
                  >
                    <span
                      className="absolute top-0.5 block h-5 w-5 rounded-full shadow transition-all"
                      style={{ backgroundColor: dark ? '#f2dfc7' : '#ffffff', left: dark ? '22px' : '2px' }}
                    />
                  </span>
                  {dark ? 'Modo oscuro activado' : 'Modo oscuro desactivado'}
                </button>
              </section>

              <section className={`${card} config-entrada`} style={{ animationDelay: '90ms' }}>
                <CardTitle
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="1" />
                      <path d="m5 17 5-5 3 3 3-3 3 3" />
                    </svg>
                  }
                  title="Imagen de fondo del inicio"
                  text="Prueba: cambia la imagen que queda detrás del buscador del inicio. Solo se ve en este navegador y puedes quitarla cuando quieras."
                />

                <div className="relative mt-5 h-48 overflow-hidden border border-crema-deep bg-crema bg-cover bg-center">
                  {background ? (
                    <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${background}")` }} />
                  ) : (
                    <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-sm text-choco/60">
                      Sin imagen personalizada
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{ backgroundColor: dark ? 'rgb(70 44 34 / 0.45)' : 'rgb(255 241 224 / 0.45)' }}
                  />
                  <div className="absolute inset-x-6 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3">
                    <span className="w-full max-w-sm border border-choco/20 bg-white px-4 py-2.5 text-sm text-choco/70">
                      Buscar postres y pines…
                    </span>
                    <span className="bg-choco px-5 py-2 text-sm font-medium text-white">Ver postres</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <input ref={backgroundInput} type="file" accept="image/*" className="sr-only" onChange={pickBackground} />
                  <button type="button" onClick={() => backgroundInput.current?.click()} className={btnPrimary}>
                    {background ? 'Cambiar imagen' : 'Elegir imagen'}
                  </button>
                  {background && (
                    <button
                      type="button"
                      onClick={() => {
                        const result = saveBackground('')
                        setBackgroundNotice(
                          result.ok
                            ? { type: 'ok', text: 'Se volvió al fondo normal.' }
                            : { type: 'error', text: result.error },
                        )
                      }}
                      className={btnGhost}
                    >
                      Quitar fondo
                    </button>
                  )}
                </div>
                <Notice notice={backgroundNotice} />
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
