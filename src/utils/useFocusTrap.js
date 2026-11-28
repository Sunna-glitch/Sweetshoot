import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Mantiene el foco del teclado dentro de un panel abierto (Tab y Mayús+Tab dan
// la vuelta dentro de él), cierra con Escape y, al cerrarse, devuelve el foco
// al elemento que lo abrió.
export default function useFocusTrap(containerRef, active, onClose) {
  // La función de cierre puede cambiar en cada render; se guarda aparte para no
  // reiniciar el panel (ni mover el foco) mientras se escribe en él.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!active) return
    const container = containerRef.current
    if (!container) return

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = () =>
      [...container.querySelectorAll(FOCUSABLE)].filter((element) => element.offsetParent !== null)

    // Enfoca el primer campo (o el panel) si el foco no está ya dentro.
    const focusTimer = setTimeout(() => {
      if (!container.contains(document.activeElement)) {
        const autofocus = container.querySelector('[data-autofocus]')
        ;(autofocus ?? focusables()[0] ?? container).focus()
      }
    }, 30)

    function handleKey(event) {
      if (event.key === 'Escape' && onCloseRef.current) {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const items = focusables()
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKey)

    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [containerRef, active])
}
