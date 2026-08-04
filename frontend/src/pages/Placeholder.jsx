import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui'

/* Temporary role landing pages — replaced with real dashboards in later phases. */
export default function Placeholder({ title, note }) {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen bg-mist">
      <header className="flex items-center justify-between border-b border-line bg-paper px-6 py-4">
        <span className="text-lg font-bold tracking-tight text-ink">Araz</span>
        <div className="flex items-center gap-4">
          {user && <span className="text-sm text-slate">{user.email} · {user.role}</span>}
          {user && (
            <Button variant="line" className="!px-4 !py-1.5 text-sm" onClick={logout}>
              Log out
            </Button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate">
          Araz · Marketplace
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
        <p className="mt-2 max-w-xl text-slate">{note}</p>
      </main>
    </div>
  )
}
