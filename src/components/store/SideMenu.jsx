import { useRef } from 'react'
import useFocusTrap from '../../utils/useFocusTrap.js'
import { Link } from 'react-router-dom'
import { MENU_ITEMS } from '../../data/menu.js'
import UserAvatar from '../UserAvatar.jsx'
import BrandLogo from './BrandLogo.jsx'

export default function SideMenu({ open, active, onSelect, onClose, user, onLogout }) {
  const panelRef = useRef(null)
  useFocusTrap(panelRef, open, onClose)

  return (
    <div
      className={`fixed inset-0 z-40 ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-choco/30 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <nav
        ref={panelRef}
        id="side-menu"
        aria-label="Menú principal"
        inert={!open}
        className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-crema-deep px-5 py-4">
          <BrandLogo />
          <button
            data-autofocus
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="flex h-9 w-9 items-center justify-center text-choco/75 transition-colors hover:bg-crema hover:text-choco"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <ul className="flex-1 overflow-y-auto py-2">
          {MENU_ITEMS.map((item, index) => {
            const isActive = item.id === active

            if (item.href) {
              return (
                <li
                  key={item.id}
                  className={MENU_ITEMS[index - 1]?.href ? '' : 'mt-2 border-t border-crema-deep pt-2'}
                >
                  <Link
                    to={item.href}
                    onClick={onClose}
                    className="flex w-full items-center border-l-2 border-transparent px-5 py-3 text-sm font-medium text-choco transition-colors hover:bg-crema"
                  >
                    {item.label}
                  </Link>
                </li>
              )
            }

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center border-l-2 px-5 py-3 text-left text-sm transition-colors ${
                    isActive
                      ? 'border-fresa bg-crema font-medium text-fresa-dark'
                      : 'border-transparent text-choco hover:bg-crema'
                  }`}
                >
                  {item.label}
                </button>
              </li>
            )
          })}
        </ul>

        <div className="border-t border-crema-deep px-5 py-4">
          <div className="flex items-center gap-3">
            <UserAvatar user={user} size="h-10 w-10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-choco">{user.name}</p>
              {user.email && <p className="truncate text-xs text-choco/75">{user.email}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 text-sm text-fresa-dark hover:underline"
          >
            Cerrar sesión
          </button>
        </div>
      </nav>
    </div>
  )
}
