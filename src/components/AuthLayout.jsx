import Logo from './Logo.jsx'

export default function AuthLayout({
  heroTitle,
  heroText,
  title,
  children,
  compact = false,
}) {
  return (
    <div className="relative min-h-svh text-white">
      <div className="relative mx-auto flex min-h-svh max-w-6xl flex-col px-6 sm:px-10">
        <header className={`auth-enter ${compact ? 'py-4' : 'py-6'}`}>
          <Logo inverted />
        </header>

        <main
          className={`grid flex-1 items-center ${
            compact ? 'gap-6 pb-6' : 'gap-10 pb-16'
          } lg:grid-cols-2 lg:gap-20`}
        >
          <section
            className={`auth-enter auth-enter-delay min-w-0 ${
              compact ? 'hidden lg:block' : undefined
            }`}
          >
            <h2
              className={`enter-float font-bold leading-[1.05] tracking-tight ${
                compact ? 'text-3xl sm:text-4xl' : 'text-3xl sm:text-4xl lg:text-6xl'
              }`}
            >
              {heroTitle}
            </h2>
            {heroText && !compact && (
              <p className="enter-only-delay mt-5 hidden max-w-sm text-sm leading-relaxed text-white/75 sm:block">
                {heroText}
              </p>
            )}
          </section>

          <section className="auth-enter auth-enter-delay-2 min-w-0 w-full max-w-sm lg:justify-self-end">
            <h1
              className={`font-semibold tracking-tight ${
                compact ? 'mb-4 text-2xl' : 'mb-6 text-2xl sm:text-3xl'
              }`}
            >
              {title}
            </h1>
            {children}
          </section>
        </main>
      </div>
    </div>
  )
}
