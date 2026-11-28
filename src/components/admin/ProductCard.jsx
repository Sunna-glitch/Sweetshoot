import { formatPrice } from '../../data/products.js'
import PinArt from '../store/PinArt.jsx'

const CATEGORY_LABELS = { postres: 'Postres', pines: 'Pines' }

// Tarjeta de solo lectura de un producto, con el botón "Editar".
export default function ProductCard({ product, onEdit, onMove, isFirst, isLast }) {
  const soldOut = Number(product.stock) === 0
  const hidden = product.active === false

  return (
    <li className={`flex flex-col border border-crema-deep bg-white ${hidden ? 'opacity-70' : ''}`}>
      <div className="aspect-[4/3] overflow-hidden bg-crema">
        {product.image ? (
          <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <PinArt color={product.color} />
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap gap-1.5">
          <span className="bg-crema px-2 py-0.5 text-[11px] font-medium">
            {CATEGORY_LABELS[product.category] ?? product.category}
          </span>
          {hidden && <span className="bg-choco/70 px-2 py-0.5 text-[11px] font-medium text-white">Oculto</span>}
          {soldOut && <span className="bg-choco px-2 py-0.5 text-[11px] font-medium text-white">Agotado</span>}
          {!soldOut && Number(product.stock) <= 5 && (
            <span className="border border-choco px-2 py-0.5 text-[11px] font-medium">⚠ Poco stock</span>
          )}
          {product.featured && (
            <span className="border border-fresa px-2 py-0.5 text-[11px] font-medium text-fresa-dark">Destacado</span>
          )}
        </div>

        <p className="mt-3 text-lg font-semibold leading-tight">{product.name}</p>
        <p className="mt-1 line-clamp-2 text-sm text-choco/75">{product.description}</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-crema-deep pt-3 text-sm">
          <div>
            <dt className="text-xs text-choco/75">Precio</dt>
            <dd className="font-semibold">{formatPrice(Number(product.price))}</dd>
          </div>
          <div>
            <dt className="text-xs text-choco/75">Cantidad</dt>
            <dd className={`font-semibold ${soldOut ? 'text-fresa-dark' : ''}`}>{product.stock}</dd>
          </div>
        </dl>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="flex-1 border border-choco px-4 py-2 text-sm font-medium transition-colors hover:bg-choco hover:text-white"
          >
            Editar
          </button>
          {onMove && (
            <>
              <button
                type="button"
                onClick={() => onMove(-1)}
                disabled={isFirst}
                aria-label={`Mover ${product.name} antes`}
                title="Mover antes"
                className="border border-crema-deep px-3 text-sm hover:border-choco disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => onMove(1)}
                disabled={isLast}
                aria-label={`Mover ${product.name} después`}
                title="Mover después"
                className="border border-crema-deep px-3 text-sm hover:border-choco disabled:opacity-30"
              >
                ↓
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  )
}
