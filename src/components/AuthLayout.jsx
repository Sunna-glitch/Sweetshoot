import { useRef } from 'react'
import logo from '../assets/logo-sweetshot.svg'
import { useCatalog } from '../catalog/catalogContext.js'
import ChocolateSplash from './ChocolateSplash.jsx'
import ChocolateWave from './ChocolateWave.jsx'
import useChocolateDip from './useChocolateDip.js'
import { BRAND_NAME, BRAND_SLOGAN } from '../constants/brand.js'

function PhotoColumn({ photos, className }) {
  return (
    <div className="overflow-hidden">
      <div className={`flex flex-col gap-3 ${className}`}>
        {[...photos, ...photos].map((src, index) => (
          <img
            key={index}
            src={src}
            alt=""
            data-dip
            className="aspect-[4/5] w-full object-cover will-change-transform"
          />
        ))}
      </div>
    </div>
  )
}

// heroTitle / heroText: título grande sobre el panel de fotos (escritorio).
// flipped: pone el panel de fotos a la derecha (registro). compact: título algo menor.
export default function AuthLayout({ title, subtitle, heroTitle, heroText, compact = false, flipped = false, children }) {
  const { siteImages } = useCatalog()
  const collageRef = useRef(null)
  const topWaveRef = useRef(null)
  const bottomWaveRef = useRef(null)
  useChocolateDip(collageRef, topWaveRef, bottomWaveRef)

  const allPhotos = siteImages.loginCollage
  const columns = [0, 1, 2].map((column) =>
    allPhotos.filter((_, index) => index % 3 === column),
  )

  return (
    <div
      className={`min-h-svh bg-crema text-choco lg:grid ${
        flipped ? 'lg:grid-cols-[1fr_1.1fr]' : 'lg:grid-cols-[1.1fr_1fr]'
      }`}
    >
      <aside
        ref={collageRef}
        aria-hidden="true"
        className={`auth-brand relative hidden h-svh overflow-hidden bg-choco lg:sticky lg:top-0 lg:block ${
          flipped ? 'lg:order-2' : ''
        }`}
      >
        <div className="grid h-full grid-cols-3 gap-3 p-3">
          <PhotoColumn photos={columns[0]} className="marquee-up" />
          <PhotoColumn photos={columns[1]} className="marquee-down" />
          <PhotoColumn photos={columns[2]} className="marquee-up" />
        </div>

        <div ref={topWaveRef} className="absolute inset-x-0 top-0 h-12 rotate-180">
          <ChocolateWave className="absolute inset-0" />
        </div>
        <ChocolateSplash position="top" className="top-[30px]" />

        <div ref={bottomWaveRef} className="absolute inset-x-0 bottom-0 h-20">
          <ChocolateWave className="absolute inset-0" />
        </div>
        <ChocolateSplash position="bottom" className="bottom-[50px]" />

        {heroTitle && (
          <div className="rise absolute bottom-24 left-8 right-8 max-w-md bg-choco/90 p-6 text-white [animation-delay:500ms]">
            <p className={`font-bold leading-none tracking-tight ${compact ? 'text-4xl' : 'text-5xl'}`}>{heroTitle}</p>
            {heroText && <p className="mt-3 text-sm leading-relaxed text-white">{heroText}</p>}
          </div>
        )}

        <p className="rise absolute bottom-3 left-6 right-6 text-sm font-semibold text-crema [animation-delay:700ms]">
          Postres hechos en casa y pines de edición limitada.
        </p>
      </aside>

      <main className={`auth-form relative flex min-h-svh flex-col overflow-hidden ${flipped ? 'lg:order-1' : ''}`}>
        <div aria-hidden="true" className="relative overflow-hidden bg-choco pb-6 pt-2 lg:hidden">
          <div className="marquee-left flex w-max gap-2">
            {[...allPhotos, ...allPhotos].map((src, index) => (
              <img key={index} src={src} alt="" className="h-24 w-24 object-cover" />
            ))}
          </div>
          <ChocolateWave className="absolute inset-x-0 bottom-0 h-12" />
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-6 sm:px-10">
          <div className="w-full max-w-sm">
            <div className="flex items-center gap-4">
              <img src={logo} alt="" className="logo-pop h-16 w-auto shrink-0" />
              <div>
                <p className="rise text-3xl leading-none tracking-tight [animation-delay:150ms]">
                  {BRAND_NAME}
                </p>
                <p className="rise mt-2 text-xs tracking-[0.25em] text-fresa-dark [animation-delay:250ms]">
                  {BRAND_SLOGAN}
                </p>
              </div>
            </div>

            <div className="rise mt-7 [animation-delay:380ms]">
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-choco/75">{subtitle}</p>}
              <div className="mt-5">{children}</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
