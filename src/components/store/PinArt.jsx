// Dibujo provisional de un pin hasta tener fotos reales.
const COLORS = {
  frosting: { bg: 'bg-white', pin: '#f4a3b8', ring: '#ffffff' },
  fresa: { bg: 'bg-frosting', pin: '#5b3a2e', ring: '#fff1e0' },
  choco: { bg: 'bg-choco', pin: '#d9728f', ring: '#fff1e0' },
}

export default function PinArt({ color = 'frosting' }) {
  const palette = COLORS[color] ?? COLORS.frosting

  return (
    <div className={`flex h-full w-full items-center justify-center ${palette.bg}`}>
      <svg viewBox="0 0 64 64" className="h-1/2 max-h-28 w-1/2 max-w-28" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill={palette.pin} />
        <circle cx="32" cy="32" r="17" fill="none" stroke={palette.ring} strokeOpacity="0.9" strokeWidth="2" />
        <circle cx="25" cy="25" r="3" fill={palette.ring} fillOpacity="0.9" />
      </svg>
    </div>
  )
}
