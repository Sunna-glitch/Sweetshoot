import { safeImage } from '../utils/image.js'

// Foto de perfil en círculo; si la cuenta no tiene, muestra las iniciales.
export default function UserAvatar({ user, size = 'h-9 w-9', className = '' }) {
  const photo = safeImage(user?.photo)
  const name = (user?.name || user?.email || '?').trim()
  const initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || '?'

  const base = `${size} shrink-0 rounded-full ring-1 ring-crema-deep`

  if (photo) {
    return (
      <img
        src={photo}
        alt={`Foto de perfil de ${name}`}
        className={`${base} object-cover ${className}`}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`${base} flex items-center justify-center bg-fresa-btn text-xs font-semibold text-white ${className}`}
    >
      {initials}
    </span>
  )
}
