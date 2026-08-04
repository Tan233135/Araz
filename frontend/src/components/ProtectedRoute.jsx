import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Guards a route subtree.
 *  - Not logged in  -> /login (remembering where they were headed)
 *  - Wrong role     -> that role's home (avoids a dead-end)
 * `roles` is an optional array of allowed role strings.
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center text-slate">
        Loading…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (roles && !roles.includes(user.role)) {
    const home = { admin: '/admin', vendor: '/vendor', customer: '/' }[user.role] || '/'
    return <Navigate to={home} replace />
  }

  return <Outlet />
}
