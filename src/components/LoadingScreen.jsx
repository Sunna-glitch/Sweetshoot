import logo from '../assets/logo-sweetshot.svg'

export default function LoadingScreen() {
  return (
    <div role="status" aria-label="Cargando" className="flex min-h-svh items-center justify-center bg-crema">
      <img src={logo} alt="" className="logo-pop h-16 w-auto" />
    </div>
  )
}
