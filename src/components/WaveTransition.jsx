import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { WaveContext } from './waveContext.js'

const TOP_WAVE =
  'M-10,12 C10,0 35,24 50,12 C70,0 90,24 110,12 L110,180 L-10,180 Z'
const BOTTOM_WAVE =
  'M-10,-60 L110,-60 L110,180 C90,192 70,168 50,180 C30,192 10,168 -10,180 Z'

export function WaveTransitionProvider({ children }) {
  const navigate = useNavigate()
  const [phase, setPhase] = useState('idle')
  const [direction, setDirection] = useState('up')
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const go = useCallback(
    (to, dir = 'up') => {
      if (phase !== 'idle') return

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches

      if (reducedMotion) {
        navigate(to)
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
