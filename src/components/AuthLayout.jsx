import Logo from './Logo.jsx'
import { SLOGAN } from '../constants/copy.js'

const PANEL_PHOTO = '/auth-bg.jpg'

const WAVE_PATH =
  'M200 0 L150 0 C195 75 200 150 188 225 C176 300 140 375 152 450 C164 525 200 600 188 675 C176 750 140 825 154 900 L200 900 Z'

function PanelWave() {
  return (
    <>
      <svg
        viewBox="0 0 200 900"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full text-pink-vivid/25"
      >
        <path fill="currentColor" transform="translate(-16 0)" d={WAVE_PATH} />
      </svg>
      <svg
        viewBox="0 0 200 900"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full text-cream"
      >
        <path fill="currentColor" d={WAVE_PATH} />
      </svg>
    </>
  )
}

function StorefrontIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4.5 10.5V20h15v-9.5" />
      <path d="M3 10.5 4.8 5a1.6 1.6 0 0 1 1.5-1.1h11.4A1.6 1.6 0 0 1 19.2 5L21 10.5" />
      <path d="M3 10.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M9.5 20v-4.5h5V20" />
    </svg>
  )
}

export default function AuthLayout({
  heroTitle,
  heroText,
  title,
  subtitle,
  children,
  compact = false,
  flipped = false,
}) {
  return (
    <div className="min-h-svh bg-cream text-brown lg:grid lg:grid-cols-2">
      <aside
        className={`auth-brand relative hidden overflow-hidden bg-brown px-12 py-14 text-cream lg:flex lg:flex-col xl:px-28 xl:pt-16 ${
          flipped ? 'lg:order-2' : ''
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <img
            src={PANEL_PHOTO}
            alt=""
            decoding="async"
            className="h-full w-full scale-105 object-cover blur-[2px]"
          />
          <div className="absolute inset-0 bg-brown/80" />
          <div className="absolute inset-0 bg-gradient-to-t from-brown-dark/90 via-brown-dark/50 to-brown-dark/70" />
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 z-[2] w-40 xl:w-44 ${
            flipped ? 'left-0 -scale-x-100' : 'right-0'
          }`}
        >
          <PanelWave />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-24 right-16 z-[3] h-12 w-12 rotate-45 rounded-xl bg-pink-vivid/80"
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-28 z-[3] h-9 w-9 rotate-12 rounded-md border border-cream/25 ${
            flipped ? 'right-20' : 'left-20'
          }`}
        />

        <div className="relative z-10">
          <span className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-cream shadow-[0_22px_44px_-24px_rgba(0,0,0,0.85)] xl:h-28 xl:w-28">
            <Logo className="h-14 w-auto xl:h-16" />
          </span>
          <p className="mt-10 text-sm font-bold uppercase tracking-[0.3em] text-cream xl:mt-12 xl:text-base">
            Sweet<span className="text-pink-bright">shot</span>
          </p>
        </div>

        <div className="relative z-10 mt-8 max-w-lg xl:mt-16">
          <h2
            className={`font-bold leading-[1.02] tracking-tight ${
              compact ? 'text-5xl xl:text-6xl' : 'text-6xl xl:text-[5rem]'
            }`}
          >
            {heroTitle}
          </h2>
          {heroText && (
            <p className="mt-4 max-w-sm text-base leading-relaxed text-cream/80 sm:text-lg">
              {heroText}
            </p>
          )}
          <span
            aria-hidden="true"
            className="mt-6 block h-1 w-16 rounded-full bg-pink-vivid"
          />
        </div>
      </aside>

      <div
        className={`auth-form relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 py-10 sm:px-10 ${
          flipped ? 'lg:order-1' : ''
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-28 hidden h-72 w-72 rounded-full bg-pink/10 blur-2xl lg:block ${
            flipped ? '-right-28' : '-left-28'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-8 hidden text-pink-vivid/70 lg:block ${
            flipped ? 'left-10' : 'right-10'
          }`}
        >
          <div className="flex -rotate-12 items-end gap-2">
            <span className="h-10 w-2 rounded-full bg-current" />
            <span className="h-14 w-2 rounded-full bg-current" />
            <span className="h-8 w-2 rounded-full bg-current" />
          </div>
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-[40%] hidden h-10 w-10 rotate-45 rounded-lg bg-pink-vivid/55 lg:block ${
            flipped ? 'right-6' : 'left-6'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-24 hidden h-72 w-72 rounded-full bg-cream-soft/70 lg:block ${
            flipped ? '-left-24' : '-right-24'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-12 hidden h-28 w-28 rounded-full bg-brown/90 lg:block ${
            flipped ? '-left-12' : '-right-12'
          }`}
        />
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-40 hidden h-24 w-24 text-brown/10 lg:block ${
            flipped ? 'left-8' : 'right-8'
          }`}
        >
          <circle cx="9" cy="20" r="1.4" />
          <circle cx="18" cy="20" r="1.4" />
          <path d="M2.5 3.5h2l2.2 10.2a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.6-1.2l1.8-7.3H6" />
        </svg>

        <div className="relative w-full min-w-0 max-w-[29rem] lg:-translate-y-6">
          <div className="auth-enter mb-6 flex flex-col items-center gap-3 text-center lg:hidden">
            <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-cream-soft">
              <Logo className="h-12 w-auto" />
            </span>
            <p className="text-[11px] uppercase tracking-[0.3em] text-brown/60">
              {SLOGAN}
            </p>
          </div>

          <section className="auth-enter rounded-[26px] border border-line/70 bg-white p-6 shadow-[0_35px_80px_-50px_rgba(74,47,39,0.55)] sm:p-10 sm:pb-14">
            <div className="mb-6 text-center sm:mb-10">
              <StorefrontIcon className="mx-auto h-14 w-14 text-pink-vivid sm:h-16 sm:w-16" />
              <h1
                className={`mt-3 font-bold leading-tight tracking-tight text-brown ${
                  compact
                    ? 'text-[1.7rem] sm:text-[1.9rem]'
                    : 'text-[1.9rem] sm:text-[2.1rem]'
                }`}
              >
                {title}
              </h1>
              {subtitle && (
                <p className="mt-2 text-[14px] text-brown/55 sm:text-[15px]">
                  {subtitle}
                </p>
              )}
            </div>

            {children}

            <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-brown/50 sm:mt-7 sm:text-[12px]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M12 3l7 3v5c0 4.6-3 7.6-7 9-4-1.4-7-4.4-7-9V6l7-3Z" />
                <path d="m9.5 12 1.8 1.8L15 10" />
              </svg>
              Tu información está protegida
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
