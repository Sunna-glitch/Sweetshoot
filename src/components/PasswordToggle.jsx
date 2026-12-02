// Botón de ojo para mostrar u ocultar la contraseña.
// Va dentro de un contenedor `relative` junto al input (que lleva `pr-11`).
export default function PasswordToggle({ visible, onToggle }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(!visible)}
      aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      aria-pressed={visible}
      className="absolute inset-y-0 right-0 flex items-center px-3.5 text-brown/75 transition-colors hover:text-brown focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-vivid"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px]"
        aria-hidden="true"
      >
        {!visible ? (
          <>
            <path d="m3 3 18 18" />
            <path d="M10.6 10.6a3 3 0 0 0 4.2 4.2" />
            <path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.2 6.2A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 3.8-.7" />
          </>
        ) : (
          <>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
          </>
        )}
      </svg>
    </button>
  )
}
