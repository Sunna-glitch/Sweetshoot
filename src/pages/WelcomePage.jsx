import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import Logo from '../components/Logo.jsx'
import { SLOGAN } from '../constants/copy.js'

export default function WelcomePage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    if (!exiting) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const timer = setTimeout(() => navigate('/login', { replace: true }), 900)

    return () => {
      document.body.style.overflow = previousOverflow
      clearTimeout(timer)
    }
  }, [exiting, navigate])

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  function handleStart() {
    setExiting(true)
  }

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden px-6 py-12">
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-white/5 transition-opacity duration-700 ease-in-out ${
          exiting ? 'opacity-0' : 'opacity-100'
        }`}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          className={`welcome-ripple h-72 w-72 sm:h-96 sm:w-96 ${
            exiting ? 'is-active' : ''
          }`}
        />
      </div>

      <div
        className={`relative z-10 flex flex-col items-center text-center ${
          exiting ? 'welcome-exit' : ''
        }`}
      >
        <Logo
          inverted
          className="welcome-item text-4xl [text-shadow:0_2px_16px_rgba(0,0,0,0.5)] sm:text-5xl lg:text-6xl"
        />
        <p className="welcome-item mt-8 max-w-md text-sm leading-relaxed text-white/90 [text-shadow:0_2px_12px_rgba(0,0,0,0.45)] sm:text-base">
          {SLOGAN}
        </p>
        <button
          type="button"
          onClick={handleStart}
          className="welcome-item btn-red mt-10 px-8 py-3 text-base transition-all duration-200 hover:scale-105 hover:bg-[#a91f24]"
        >
          Iniciar
        </button>
      </div>
    </main>
  )
}
