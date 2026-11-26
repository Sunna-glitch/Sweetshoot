import logo from '../assets/logo-sweetshot.svg'

// Se muestra cuando faltan las claves de Supabase en .env.local.
export default function SetupNotice() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-crema px-6 py-12 text-choco">
      <div className="w-full max-w-lg">
        <img src={logo} alt="" className="h-16 w-auto" />
        <h1 className="mt-6 text-3xl font-bold tracking-tight">Falta conectar la base de datos</h1>
        <p className="mt-3 text-sm leading-relaxed text-choco/80">
          La app necesita las claves de Supabase para funcionar. Crea un archivo{' '}
          <code className="bg-white px-1.5 py-0.5">.env.local</code> en la carpeta del proyecto
          (puedes copiar <code className="bg-white px-1.5 py-0.5">.env.example</code>) con:
        </p>
        <pre className="mt-4 overflow-x-auto bg-choco p-4 text-xs leading-relaxed text-crema">
{`VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key`}
        </pre>
        <p className="mt-4 text-sm text-choco/80">
          Después reinicia <code className="bg-white px-1.5 py-0.5">npm run dev</code>. Los pasos
          completos están en <code className="bg-white px-1.5 py-0.5">docs/SUPABASE.md</code>.
        </p>
      </div>
    </main>
  )
}
