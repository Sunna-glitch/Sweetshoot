import { useState } from 'react'
import { PICKUP_OPTIONS, formatPrice } from '../../data/products.js'
import PinArt from './PinArt.jsx'

const INTERVAL_MS = 10000

export default function ProductCarousel({ products }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [pickup, setPickup] = useState(PICKUP_OPTIONS[0].id)
  const [message, setMessage] = useState('')

  const count = products.length
  const current = products[Math.min(index, count - 1)]

  if (!current) return null

  function goTo(next) {
    setIndex((next + count) % count)
    setMessage('')
  }

  function handlePay() {
    const option = PICKUP_OPTIONS.find((item) => item.id === pickup)
    setMessage(`${current.name} · ${option.label}. El pago llegará en la siguiente fase.`)
  }

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Productos destacados"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="overflow-hidden border border-crema-deep bg-white"
    >
      <div
        key={current.id}
        className="fade-in grid md:grid-cols-[1.1fr_1.2fr_0.9fr]"
        aria-live={paused ? 'polite' : 'off'}
      >
        <div className="aspect-[4/3] overflow-hidden bg-crema md:aspect-auto md:min-h-72">
          {current.image ? (
            <img
              src={current.image}
              alt={current.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <PinArt color={current.color} />
          )}
        </div>

        <div className="border-crema-deep p-6 md:border-x md:p-8">
          <p className="text-xs font-medium uppercase tracking-wider text-fresa">
            {current.category === 'pines' ? 'Pines' : 'Postres'}
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-choco">{current.name}</h3>
          <p className="mt-3 text-sm leading-relaxed text-choco/70">{current.description}</p>
        </div>

        <div className="flex flex-col bg-crema p-6 md:p-8">
          <p className="text-xs font-medium uppercase tracking-wider text-fresa">Precio y compra</p>
          <p className="mt-2 text-3xl font-semibold text-choco">{formatPrice(current.price)}</p>

          <fieldset className="mt-5">
            <legend className="sr-only">Modalidad</legend>
            <div className="space-y-2">
              {PICKUP_OPTIONS.map((option) => (
                <label key={option.id} className="flex cursor-pointer items-center gap-2 text-sm text-choco">
                  <input
                    type="radio"
                    name="pickup"
                    value={option.id}
                    checked={pickup === option.id}
                    onChange={() => setPickup(option.id)}
                    className="h-4 w-4 accent-fresa"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            onClick={handlePay}
            className="mt-6 bg-fresa px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-fresa-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fresa"
          >
            Pagar
          </button>

          {message && (
            <p role="status" className="mt-3 text-xs text-fresa-dark">
              {message}
            </p>
          )}
        </div>
      </div>

      {count > 1 && (
        <div className="relative flex items-center justify-between border-t border-crema-deep px-4 py-3">
          {/* La barra se llena en 10 s; al terminar pasa al siguiente producto. */}
          <span
            key={`${current.id}-progress`}
            aria-hidden="true"
            onAnimationEnd={() => goTo(index + 1)}
            style={{ animationDuration: `${INTERVAL_MS}ms` }}
            className={`carousel-progress absolute inset-x-0 -top-px h-0.5 bg-fresa ${
              paused ? 'is-paused' : ''
            }`}
          />
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Producto anterior"
            className="flex h-8 w-8 items-center justify-center text-choco/60 transition-colors hover:bg-crema hover:text-fresa"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 6-6 6 6 6" />
            </svg>
          </button>

          <div className="flex gap-2">
            {products.map((product, position) => (
              <button
                key={product.id}
                type="button"
                onClick={() => goTo(position)}
                aria-label={`Ver ${product.name}`}
                aria-current={position === index ? 'true' : undefined}
                className={`h-1.5 transition-all ${
                  position === index ? 'w-6 bg-fresa' : 'w-3 bg-crema-deep hover:bg-fresa/40'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Producto siguiente"
            className="flex h-8 w-8 items-center justify-center text-choco/60 transition-colors hover:bg-crema hover:text-fresa"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </section>
  )
}
