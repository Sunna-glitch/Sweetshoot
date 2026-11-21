import AuthProviders from './AuthProviders.jsx'

export default function AuthLayout({ title, children }) {
  return (
    <main className="auth-page relative min-h-svh px-6 py-10 text-white sm:px-10 lg:px-16">
      <div className="relative z-10 mx-auto grid min-h-[calc(100svh-5rem)] max-w-5xl grid-cols-1 items-center gap-12 lg:grid-cols-2">
        <section className="text-center lg:text-left">
          <div className="logo-ring mx-auto flex h-44 w-44 items-center justify-center rounded-full border border-white/25 bg-white/5 text-base uppercase tracking-[0.2em] text-white/50 backdrop-blur-sm lg:mx-0">
            logo
          </div>
          <h1 className="mt-8 text-5xl font-semibold leading-none tracking-tight text-white">
            Welcome
          </h1>
          <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-white/70 lg:mx-0">
            slogan
          </p>

          <AuthProviders />
        </section>

        <section className="w-full max-w-sm justify-self-center lg:justify-self-end">
          <h2 className="mb-6 text-2xl font-semibold text-white">{title}</h2>
          {children}
        </section>
      </div>
    </main>
  )
}
