const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1920&q=70'

export default function AuthBackground({ dark = true }) {
  return (
    <div className="absolute inset-0 bg-navy-dark bg-cover bg-center">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${BACKGROUND_IMAGE})` }}
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 transition-colors duration-700 ease-in-out ${
          dark ? 'bg-ink/75' : 'bg-ink/30'
        }`}
      />
    </div>
  )
}
