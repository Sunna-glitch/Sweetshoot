// Ola de chocolate animada para el collage del login y el registro.
// Dos capas que se mueven a distinta velocidad y un brillo encima.
const FRONT = 'M0 22 Q75 13 150 22 Q225 31 300 22 Q375 13 450 22 Q525 31 600 22 Q675 13 750 22 Q825 31 900 22 Q975 13 1050 22 Q1125 31 1200 22 Q1275 13 1350 22 Q1425 31 1500 22 Q1575 13 1650 22 Q1725 31 1800 22 Q1875 13 1950 22 Q2025 31 2100 22 Q2175 13 2250 22 Q2325 31 2400 22 V60 H0 Z'
const BACK = 'M0 16 Q100 8 200 16 Q300 24 400 16 Q500 8 600 16 Q700 24 800 16 Q900 8 1000 16 Q1100 24 1200 16 Q1300 8 1400 16 Q1500 24 1600 16 Q1700 8 1800 16 Q1900 24 2000 16 Q2100 8 2200 16 Q2300 24 2400 16 V60 H0 Z'
const GLOSS = 'M0 22 Q75 13 150 22 Q225 31 300 22 Q375 13 450 22 Q525 31 600 22 Q675 13 750 22 Q825 31 900 22 Q975 13 1050 22 Q1125 31 1200 22 Q1275 13 1350 22 Q1425 31 1500 22 Q1575 13 1650 22 Q1725 31 1800 22 Q1875 13 1950 22 Q2025 31 2100 22 Q2175 13 2250 22 Q2325 31 2400 22'

export default function ChocolateWave({ className = '' }) {
  return (
    <div aria-hidden="true" className={`choco-rise pointer-events-none overflow-hidden ${className}`}>
      <svg viewBox="0 0 2400 60" preserveAspectRatio="none" className="choco-wave-back absolute inset-y-0 left-0 h-full w-[200%]">
        <path d={BACK} fill="#462c22" />
      </svg>
      <svg viewBox="0 0 2400 60" preserveAspectRatio="none" className="choco-wave-front absolute inset-y-0 left-0 h-full w-[200%]">
        <path d={FRONT} fill="#5b3a2e" />
        <path d={GLOSS} fill="none" stroke="#f4a3b8" strokeOpacity="0.55" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}
