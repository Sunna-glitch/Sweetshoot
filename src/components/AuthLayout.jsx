import Logo from './Logo.jsx'

const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1920&q=70'

export default function AuthLayout({ heroTitle, heroText, title, children }) {
  return (
    <div
      className="relative min-h-svh bg-navy-dark bg-cover bg-center text-white"
      style={{ backgroundImage: `url(${BACKGROUND_IMAGE})` }}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-ink/75" />

      <div className="relative mx-auto flex min-h-svh max-w-6xl flex-col px-6 sm:px-10">
        <header className="py-6">
          <Logo inverted />
        </header>

        <main className="grid flex-1 items-center gap-10 pb-16 lg:grid-cols-2 lg:gap-20">
          <section>
            <h2 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
              {heroTitle}
            </h2>
            {heroText && (
              <p className="mt-5 hidden max-w-sm text-sm leading-relaxed text-white/75 sm:block">
                {heroText}
              </p>
            )}
          </section>

          <section className="w-full max-w-sm lg:justify-self-end">
            <h1 className="mb-6 text-3xl font-semibold tracking-tight">{title}</h1>
            {children}
          </section>
        </main>
      </div>
    </div>
  )
}
