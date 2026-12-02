import logo from '../assets/logo-sweetshot.svg'
import { useTheme } from '../theme/themeContext.js'

export default function LoadingScreen() {
  const { dark } = useTheme()
  return (
    <div
      role="status"
      aria-label="Cargando"
      className="flex min-h-svh items-center justify-center bg-crema"
      data-theme={dark ? 'dark' : undefined}
    >
      <img src={logo} alt="" className="logo-pop h-16 w-auto" />
    </div>
  )
}
