export default function AuthLayout({ children }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-white px-6 py-12">
      <div className="w-full max-w-xs">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-3xl font-light tracking-tight text-slate-900">
            Welcome
          </h1>
          <div className="mt-8 flex h-40 w-40 items-center justify-center rounded-full border border-slate-300 text-sm uppercase tracking-[0.2em] text-slate-400">
            logo
          </div>
          <p className="mt-3 text-sm text-slate-500">slogan</p>
        </div>

        <div className="mt-10">{children}</div>
      </div>
    </main>
  )
}
