import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/* Dense pine-sidebar shell for the vendor and admin dashboards. */
export default function DashboardLayout({ title, nav, children }) {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen bg-mist md:flex">
      <aside className="bg-pine text-paper md:min-h-screen md:w-60">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <Link to="/" className="text-lg font-extrabold tracking-tight text-paper">
            Araz
          </Link>
          <p className="hidden text-xs text-peri md:mt-1 md:block">{title}</p>
          {/* Mobile-only logout (the desktop one lives at the sidebar bottom) */}
          <button onClick={logout} className="text-sm text-peri underline-offset-2 hover:underline md:hidden">
            Log out
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:mt-4 md:flex-col md:gap-0.5">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${
                  isActive ? 'bg-teal text-paper' : 'text-peri hover:bg-white/10'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden px-5 py-4 md:mt-auto md:block">
          <p className="truncate text-xs text-peri">{user?.email}</p>
          <button onClick={logout} className="mt-2 text-sm text-paper underline-offset-2 hover:underline">
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 px-4 py-6 sm:px-8">{children}</main>
    </div>
  )
}
