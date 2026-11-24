// Gotitas de chocolate que saltan en la superficie (abajo) o caen (arriba),
// justo donde los postres entran y salen de la ola.
const COLUMNS = ['16.6%', '50%', '83.3%']
const DROPS = [
  { offset: -14, size: 7, delay: 0 },
  { offset: 10, size: 5, delay: 0.7 },
  { offset: -2, size: 6, delay: 1.5 },
]

export default function ChocolateSplash({ position = 'bottom', className = '' }) {
  const animation = position === 'bottom' ? 'splash-jump' : 'splash-drip'

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 ${className}`}>
      {COLUMNS.map((left, column) =>
        DROPS.map((drop, index) => (
          <span
            key={`${column}-${index}`}
            className={`${animation} absolute rounded-full bg-choco`}
            style={{
              left: `calc(${left} + ${drop.offset}px)`,
              width: drop.size,
              height: drop.size,
              animationDelay: `${drop.delay + column * 0.45}s`,
            }}
          />
        )),
      )}
    </div>
  )
}
