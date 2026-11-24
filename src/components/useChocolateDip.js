import { useEffect } from 'react'

// Cuánto de la ola (desde su borde) queda por encima de la superficie del
// chocolate. Coincide con la forma de ChocolateWave (línea base en 22/60).
const SURFACE = 22 / 60

const clamp = (value) => Math.min(1, Math.max(0, value))
const easeOut = (t) => 1 - (1 - t) ** 3

// Efecto "baño de chocolate": cuando una foto del collage se acerca a la ola de
// arriba o de abajo, se encoge, se inclina y se oscurece hasta hundirse; al
// salir hace lo contrario. Se calcula en cada fotograma según su posición.
export default function useChocolateDip(containerRef, topWaveRef, bottomWaveRef) {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame

    function update() {
      frame = requestAnimationFrame(update)

      // El collage solo se ve en pantallas anchas.
      if (container.offsetParent === null) return

      const box = container.getBoundingClientRect()
      const top = topWaveRef.current?.getBoundingClientRect()
      const bottom = bottomWaveRef.current?.getBoundingClientRect()
      const topSurface = top ? top.bottom - top.height * SURFACE : box.top
      const bottomSurface = bottom ? bottom.top + bottom.height * SURFACE : box.bottom

      const images = container.querySelectorAll('[data-dip]')
      images.forEach((image, index) => {
        const rect = image.getBoundingClientRect()
        const center = rect.top + rect.height / 2
        // Empieza cuando el borde de la foto está a punto de tocar el chocolate
        // y termina cuando ya está casi sumergida.
        const distance = Math.min(center - topSurface, bottomSurface - center)
        const t = easeOut(clamp((distance - rect.height * 0.15) / (rect.height * 0.5)))

        if (t >= 1) {
          if (image.style.transform) {
            image.style.transform = ''
            image.style.filter = ''
          }
          return
        }

        const tilt = (index % 2 === 0 ? 1 : -1) * (1 - t) * 6
        image.style.transform = `scale(${0.78 + 0.22 * t}) rotate(${tilt}deg)`
        image.style.filter = `sepia(${(1 - t) * 0.9}) saturate(${0.5 + 0.5 * t}) brightness(${0.45 + 0.55 * t})`
      })
    }

    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [containerRef, topWaveRef, bottomWaveRef])
}
