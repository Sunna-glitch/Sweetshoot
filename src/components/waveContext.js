import { createContext, useContext } from 'react'

export const WaveContext = createContext(null)

export function useWaveNavigate() {
  const go = useContext(WaveContext)

  if (!go) {
    throw new Error(
      'useWaveNavigate debe usarse dentro de un WaveTransitionProvider',
    )
  }

  return go
}
