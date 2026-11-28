import { useId, useState } from 'react'
import { imageSrc, isSafeImageUrl, prepareImage } from '../../utils/image.js'

// Muestra una imagen y permite cambiarla subiendo un archivo o pegando un enlace.
export default function ImagePicker({ src, fallback, label, onChange, aspect = 'aspect-square', maxSize }) {
  const inputId = useId()
  const [showUrl, setShowUrl] = useState(false)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError('')
    setBusy(true)
    try {
      onChange(await prepareImage(file, maxSize))
    } catch (problem) {
      setError(problem.message || 'No se pudo leer la imagen.')
    } finally {
      setBusy(false)
    }
  }

  function handleUrl(event) {
    event.preventDefault()
    const value = url.trim()

    if (!isSafeImageUrl(value) || value.startsWith('/')) {
      setError('Pega un enlace que empiece por http:// o https:// (sin espacios ni comillas).')
      return
    }

    setError('')
    onChange(value)
    setUrl('')
    setShowUrl(false)
  }

  return (
    <div>
      <div className={`${aspect} w-full overflow-hidden bg-crema`}>
        {imageSrc(src) ? (
          <img src={imageSrc(src)} alt={label} className="h-full w-full object-cover" />
        ) : (
          fallback
        )}
      </div>

      <div className="mt-2 flex gap-2 text-xs">
        <label
          htmlFor={inputId}
          className="flex-1 cursor-pointer border border-crema-deep bg-white px-2 py-1.5 text-center font-medium text-choco transition-colors hover:border-fresa hover:text-fresa-dark"
        >
          {busy ? 'Cargando…' : 'Subir'}
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="sr-only"
          aria-label={`Subir imagen para ${label}`}
        />
        <button
          type="button"
          onClick={() => setShowUrl((open) => !open)}
          aria-expanded={showUrl}
          className="flex-1 border border-crema-deep bg-white px-2 py-1.5 font-medium text-choco transition-colors hover:border-fresa hover:text-fresa-dark"
        >
          Enlace
        </button>
      </div>

      {showUrl && (
        <form onSubmit={handleUrl} className="mt-2 flex gap-1">
          <input
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://…"
            aria-label={`Enlace de imagen para ${label}`}
            className="min-w-0 flex-1 border border-crema-deep bg-white px-2 py-1.5 text-xs outline-none focus:border-fresa"
          />
          <button type="submit" className="bg-choco px-2 text-xs font-medium text-white hover:bg-choco-dark">
            Usar
          </button>
        </form>
      )}

      {error && <p className="mt-1 text-xs text-fresa-dark">{error}</p>}
    </div>
  )
}
