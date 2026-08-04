import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

/* Public marketplace chrome: top nav with search, category link, auth state. */
export default function MarketLayout() {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  const onSearch = (e) => {
    e.preventDefault()
    setMenuOpen(false)
    navigate(`/products?search=${encodeURIComponent(q)}`)
  }

  const dashHref = { vendor: '/vendor', admin: '/admin', customer: null }[user?.role]

  return (
    <div className="min-h-screen bg-mist flex flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6">
          <Link to="/" className="text-xl font-extrabold tracking-tight text-ink">
            Araz
          </Link>

          {/* Desktop search */}
          <form onSubmit={onSearch} className="hidden flex-1 sm:block">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products, stores…"
              className="w-full rounded-full border border-line bg-mist px-4 py-2 text-sm outline-none focus:border-teal"
            />
          </form>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-3 text-sm sm:flex">
            <NavLink to="/products" className="text-ink hover:text-teal">
              Browse
            </NavLink>
            {dashHref && (
              <NavLink to={dashHref} className="font-medium text-teal">
                Dashboard
              </NavLink>
            )}
            {user?.role === 'customer' && (
              <NavLink to="/orders" className="text-ink hover:text-teal">
                Orders
              </NavLink>
            )}
            {(!user || user.role === 'customer') && (
              <NavLink to="/cart" className="relative text-ink hover:text-teal" aria-label="Cart">
                Cart
                {count > 0 && (
                  <span className="absolute -right-3 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] font-semibold text-paper">
                    {count}
                  </span>
                )}
              </NavLink>
            )}
            {user ? (
              <button
                onClick={logout}
                className="rounded-full border border-ink px-4 py-1.5 text-ink transition hover:bg-ink hover:text-paper"
              >
                Log out
              </button>
            ) : (
              <>
                <Link to="/login" className="text-ink hover:text-teal">
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-full bg-teal px-4 py-1.5 text-paper hover:opacity-90"
                >
                  Sign up
                </Link>
              </>
            )}
          </nav>

          {/* Mobile: cart + hamburger (everything else lives in the menu) */}
          <div className="ml-auto flex items-center gap-1 sm:hidden">
            {(!user || user.role === 'customer') && (
              <Link to="/cart" className="relative rounded-lg p-2 text-ink" aria-label="Cart">
                Cart
                {count > 0 && (
                  <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] font-semibold text-paper">
                    {count}
                  </span>
                )}
              </Link>
            )}
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-ink"
              aria-label="Menu"
              aria-expanded={menuOpen}
            >
              {/* hamburger / close icon */}
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {menuOpen ? (
                  <><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></>
                ) : (
                  <><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></>
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {menuOpen && (
          <div className="border-t border-line bg-paper px-4 py-4 sm:hidden">
            <form onSubmit={onSearch}>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products, stores…"
                className="w-full rounded-full border border-line bg-mist px-4 py-2 text-sm outline-none focus:border-teal"
              />
            </form>
            <nav className="mt-3 flex flex-col gap-1 text-sm">
              <NavLink to="/products" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-ink hover:bg-mist">
                Browse
              </NavLink>
              {dashHref && (
                <NavLink to={dashHref} onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 font-medium text-teal hover:bg-mist">
                  Dashboard
                </NavLink>
              )}
              {user?.role === 'customer' && (
                <NavLink to="/orders" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-ink hover:bg-mist">
                  Orders
                </NavLink>
              )}
              {user ? (
                <button
                  onClick={() => { setMenuOpen(false); logout() }}
                  className="mt-1 rounded-lg px-3 py-2 text-left text-ink hover:bg-mist"
                >
                  Log out
                </button>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="flex-1 rounded-full border border-ink px-4 py-2 text-center text-ink">
                    Sign in
                  </Link>
                  <Link to="/signup" onClick={() => setMenuOpen(false)} className="flex-1 rounded-full bg-teal px-4 py-2 text-center text-paper">
                    Sign up
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate sm:px-6">
          <span className="font-bold text-ink">Araz</span> · Multi-vendor marketplace ·
          A university MVP.
        </div>
      </footer>
    </div>
  )
}
