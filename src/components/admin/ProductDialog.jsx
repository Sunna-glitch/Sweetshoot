import { useEffect, useRef, useState } from 'react'
import PinArt from '../store/PinArt.jsx'
import ImagePicker from './ImagePicker.jsx'

const inputClass =
  'mt-1 w-full border border-crema-deep bg-white px-3 py-2.5 text-sm text-choco outline-none focus:border-fresa'

const EMPTY = {
  name: '',
  description: '',
  price: '',
  stock: '',
  image: null,
  featured: false,
  active: true,
}

function validate(form, mode) {
  const errors = {}
  if (mode === 'create' && !form.image) errors.image = 'Elige una imagen para el producto.'
  if (!form.name.trim()) errors.name = 'Escribe el nombre.'
  if (!form.description.trim()) errors.description = 'Escribe una descripción corta.'
  if (form.price === '' || !(Number(form.price) >= 0)) errors.price = 'Pon un precio válido.'
  const stock = Number(form.stock)
  if (form.stock === '' || !Number.isInteger(stock) || stock < 0) {
    errors.stock = 'La cantidad debe ser un número entero, 0 o más.'
  }
  return errors
}

// Panel para crear o editar un producto.
// mode 'create': empieza vacío y pide todos los datos, imagen incluida.
// mode 'edit': empieza con los datos de `product` y solo guarda lo que cambie.
export default function ProductDialog({ open, mode = 'create', product, category, onClose, onSubmit }) {
  const isEdit = mode === 'edit'
  const [form, setForm] = useState(() =>
    isEdit
      ? {
          name: product.name,
          description: product.description ?? '',
          category: product.category,
          price: String(product.price),
          stock: String(product.stock),
          image: product.image,
          featured: Boolean(product.featured),
          active: product.active !== false,
        }
      : { ...EMPTY, category },
  )
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')
  const firstField = useRef(null)

  useEffect(() => {
    if (!open) return

    const focusTimer = setTimeout(() => firstField.current?.focus(), 50)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKey(event) {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKey)

    return () => {
      clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, saving, onClose])

  if (!open) return null

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validate(form, mode)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    setServerError('')
    const data = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
      image: form.image,
      featured: form.featured,
      active: form.active,
    }

    // Al editar, solo se envían los campos que cambiaron.
    const original = isEdit
      ? {
          name: product.name,
          description: product.description ?? '',
          category: product.category,
          price: Number(product.price),
          stock: Number(product.stock),
          image: product.image,
          featured: Boolean(product.featured),
          active: product.active !== false,
        }
      : null
    const changes = isEdit
      ? Object.fromEntries(Object.entries(data).filter(([field, value]) => value !== original[field]))
      : data

    if (isEdit && Object.keys(changes).length === 0) {
      setSaving(false)
      onClose()
      return
    }

    const result = await onSubmit(changes)
    setSaving(false)

    if (result.ok) {
      onClose()
    } else {
      setServerError(result.error)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-choco/40" onClick={() => !saving && onClose()} />

      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-product-title"
        onSubmit={handleSubmit}
        noValidate
        className="relative flex max-h-[92svh] w-full max-w-3xl flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-crema-deep px-6 py-4">
          <h2 id="new-product-title" className="text-xl font-bold">
            {isEdit ? `Editar: ${product.name}` : 'Nuevo producto'}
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

        <div className="grid flex-1 gap-6 overflow-y-auto px-6 py-6 md:grid-cols-[240px_1fr]">
          <div>
            <p className="text-sm font-medium">Imagen</p>
            <p className="mb-2 text-xs text-choco/60">Súbela desde tu equipo o pega un enlace.</p>
            <div className={errors.image ? 'outline outline-2 outline-offset-2 outline-fresa' : ''}>
              <ImagePicker
                src={form.image}
                label={form.name || 'Producto nuevo'}
                aspect="aspect-square"
                fallback={
                  isEdit ? (
                    <PinArt color={product.color} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-center text-xs text-choco/50">
                      Sin imagen
                    </div>
                  )
                }
                onChange={(value) => update('image', value)}
              />
            </div>
            {errors.image && <p className="mt-2 text-xs text-fresa-dark">{errors.image}</p>}
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium">
              Nombre
              <input
                ref={firstField}
                type="text"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="Ej. Tarta de fresa"
                aria-invalid={Boolean(errors.name)}
                className={inputClass}
              />
              {errors.name && <span className="mt-1 block text-xs font-normal text-fresa-dark">{errors.name}</span>}
            </label>

            <label className="block text-sm font-medium">
              Descripción
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="Ingredientes, tamaño o porción…"
                aria-invalid={Boolean(errors.description)}
                className={`${inputClass} resize-y`}
              />
              {errors.description && (
                <span className="mt-1 block text-xs font-normal text-fresa-dark">{errors.description}</span>
              )}
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-sm font-medium">
                Categoría
                <select
                  value={form.category}
                  onChange={(event) => update('category', event.target.value)}
                  className={inputClass}
                >
                  <option value="postres">Postres</option>
                  <option value="pines">Pines</option>
                </select>
              </label>
              <label className="block text-sm font-medium">
                Precio ($)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.price}
                  onChange={(event) => update('price', event.target.value)}
                  aria-invalid={Boolean(errors.price)}
                  className={inputClass}
                />
                {errors.price && <span className="mt-1 block text-xs font-normal text-fresa-dark">{errors.price}</span>}
              </label>
              <label className="block text-sm font-medium">
                Cantidad
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.stock}
                  onChange={(event) => update('stock', event.target.value)}
                  aria-invalid={Boolean(errors.stock)}
                  className={inputClass}
                />
                {errors.stock && <span className="mt-1 block text-xs font-normal text-fresa-dark">{errors.stock}</span>}
              </label>
            </div>

            <div className="space-y-2 border-t border-crema-deep pt-4 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) => update('featured', event.target.checked)}
                  className="h-4 w-4 accent-fresa"
                />
                Destacado (sale en el carrusel de la portada)
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => update('active', event.target.checked)}
                  className="h-4 w-4 accent-fresa"
                />
                {isEdit ? 'Visible en la tienda' : 'Visible en la tienda desde ya'}
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-crema-deep bg-crema px-6 py-4">
          {serverError && (
            <p role="alert" className="mr-auto text-sm text-fresa-dark">
              {serverError}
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
              type="submit"
              disabled={saving}
              className="bg-fresa px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-fresa-dark disabled:opacity-60"
            >
              {saving ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
