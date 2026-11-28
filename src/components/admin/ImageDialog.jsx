import { useEffect, useState } from 'react'
import ImagePicker from './ImagePicker.jsx'

// Panel para cambiar una imagen del sitio: vista previa, subir o enlace, y guardar.
export default function ImageDialog({ title, description, current, aspect, maxSize, removable = false, emptyText, onClose, onSave }) {
  const [image, setImage] = useState(current)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const changed = image !== current

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKey(event) {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [saving, onClose])

  async function handleSave() {
    setSaving(true)
    setError('')
    const result = await onSave(image)
    setSaving(false)
    if (result.ok) onClose()
    else setError(result.error)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-choco/40" onClick={() => !saving && onClose()} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-dialog-title"
        className="relative flex max-h-[92svh] w-full max-w-xl flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-crema-deep px-6 py-4">
          <h2 id="image-dialog-title" className="text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center text-choco/60 hover:bg-crema hover:text-choco"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6">
          {description && <p className="mb-4 text-sm text-choco/70">{description}</p>}
          <ImagePicker
            src={image}
            label={title}
            aspect={aspect}
            maxSize={maxSize}
            onChange={setImage}
            fallback={
              <div className="flex h-full w-full items-center justify-center px-4 text-center text-xs text-choco/50">
                {emptyText ?? 'Sin imagen'}
              </div>
            }
          />
          {removable && image && (
            <button
              type="button"
              onClick={() => setImage(null)}
              className="mt-2 text-xs text-choco/60 underline-offset-4 hover:text-fresa hover:underline"
            >
              Quitar imagen
            </button>
          )}
          <p className="mt-3 text-xs text-choco/60">
            Usa <strong>Subir</strong> para elegir una foto de tu equipo o <strong>Enlace</strong> para pegar la
            dirección de una imagen. Se verá aquí antes de guardar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-crema-deep bg-crema px-6 py-4">
          {error && (
            <p role="alert" className="mr-auto text-sm text-fresa-dark">
              {error}
            </p>
          )}
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 text-sm text-choco/70 hover:text-choco"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !changed}
              className="bg-fresa px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-fresa-dark disabled:opacity-60"
            >
              {saving ? 'Guardando…' : image ? 'Guardar imagen' : 'Guardar sin imagen'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
