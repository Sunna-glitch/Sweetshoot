import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { WaveContext } from './waveContext.js'

const TOP_WAVE =
  'M-10,12 C10,0 35,24 50,12 C70,0 90,24 110,12 L110,180 L-10,180 Z'
const BOTTOM_WAVE =
  'M-10,-60 L110,-60 L110,180 C90,192 70,168 50,180 C30,192 10,168 -10,180 Z'

function supportsPanelSwap() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false
  }

  return (
    window.matchMedia('(min-width: 1024px)').matches &&
    typeof document.startViewTransition === 'function'
  )
}

export function WaveTransitionProvider({ children }) {
  const navigate = useNavigate()
  const [phase, setPhase] = useState('idle')
  const [direction, setDirection] = useState('up')
  const timers = useRef([])
  const swapping = useRef(false)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const go = useCallback(
    (to, dir = 'up') => {
      if (phase !== 'idle' || swapping.current) return

      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      if (reducedMotion) {
        navigate(to)
        return
      }

      if (supportsPanelSwap()) {
        swapping.current = true
        let navigated = false

        const navigateOnce = () => {
          if (navigated) return
          navigated = true
          flushSync(() => navigate(to))
        }

        const transition = document.startViewTransition(navigateOnce)

        const safety = setTimeout(() => {
          if (!navigated) {
            navigateOnce()
            swapping.current = false
          }
        }, 160)

        transition.finished
          .catch(() => {})
          .finally(() => {
            clearTimeout(safety)
            navigateOnce()
            swapping.current = false
          })
        return
      }

      setDirection(dir)
      setPhase('cover')

      timers.current.push(
        setTimeout(() => {
          navigate(to)
          setPhase('reveal')
          timers.current.push(setTimeout(() => setPhase('idle'), 700))
        }, 650),
      )
    },
    [navigate, phase],
  )

  return (
    <WaveContext.Provider value={go}>
      {children}
      {phase === 'cover' && <Wave variant="cover" direction={direction} />}
      {phase === 'reveal' && <Wave variant="reveal" direction={direction} />}
    </WaveContext.Provider>
  )
}

function Wave({ variant, direction }) {
  const usesTopWave =
    variant === 'cover' ? direction === 'up' : direction === 'down'

  return (
    <div
      className={`wave-overlay wave-${variant}-${direction}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d={usesTopWave ? TOP_WAVE : BOTTOM_WAVE} />
      </svg>
    </div>
  )
}
