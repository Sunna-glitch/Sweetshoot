import Logo from './Logo.jsx'
import { SLOGAN } from '../constants/copy.js'

export default function AuthLayout({
  heroTitle,
  heroText,
  title,
  children,
  compact = false,
}) {
  return (
    <div className="min-h-svh bg-cream text-brown lg:grid lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-center bg-brown px-14 py-16 text-cream lg:flex xl:px-20">
        <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-cream">
          <Logo className="h-12 w-auto" />
        </span>

        <p className="mt-10 text-xs font-medium uppercase tracking-[0.3em] text-pink">
          Sweetshot
        </p>

        <h2
          className={`mt-3 max-w-md font-semibold leading-[1.08] tracking-tight ${
            compact ? 'text-4xl' : 'text-4xl xl:text-5xl'
          }`}
        >
          {heroTitle}
        </h2>

        {heroText && (
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/70">
            {heroText}
          </p>
        )}

        <span aria-hidden="true" className="mt-14 h-1 w-12 bg-pink" />
      </aside>

      <div className="flex min-h-svh items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="auth-enter mb-8 flex flex-col items-center gap-3 text-center lg:hidden">
            <Logo className="h-16 w-auto" />
            <p className="text-[11px] uppercase tracking-[0.3em] text-brown/60">
              {SLOGAN}
            </p>
          </div>

          <section className="auth-enter auth-enter-delay-2 border border-line bg-white p-6 shadow-[0_28px_60px_-34px_rgba(99,64,54,0.55)] sm:p-8">
            <h1
              className={`mb-6 text-center font-semibold tracking-tight ${
                compact ? 'text-2xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              {title}
            </h1>
            {children}
          </section>
        </div>
      </div>
    </div>
  )
}
