import logo from '../../assets/logo-sweetshot.svg'
import { BRAND_NAME, BRAND_SLOGAN } from '../../constants/brand.js'

// Logo de Sweetshot. `size` controla la altura del cupcake.
// - inline: cupcake + nombre en una línea (cabecera, menú, pie)
// - stacked: cupcake grande, nombre y eslogan centrados (portada)
export default function BrandLogo({ variant = 'inline', light = false, className = '' }) {
  const nameColor = light ? 'text-white' : 'text-choco'

  if (variant === 'stacked') {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <img src={logo} alt="" className="h-40 w-auto sm:h-52" />
        <p className={`mt-6 text-5xl font-normal tracking-tight sm:text-6xl ${nameColor}`}>
          {BRAND_NAME}
        </p>
        <p className="mt-3 text-base tracking-[0.25em] text-fresa-dark sm:text-lg">{BRAND_SLOGAN}</p>
      </div>
    )
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src={logo} alt="" className="h-8 w-auto" />
      <span className={`text-xl tracking-tight ${nameColor}`}>{BRAND_NAME}</span>
    </span>
  )
}
