import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import api from '../../lib/api'
import { ADMIN_NAV } from './nav'

const ROLES = ['', 'customer', 'vendor', 'admin']

export default function AdminUsers() {
  const [role, setRole] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const params = role ? { role } : {}
    api.get('/admin/users/', { params }).then((r) => setRows(r.data?.results ?? [])).catch(() => setRows([])).finally(() => setLoading(false))
  }
  useEffect(load, [role])

  const ban = async (u) => {
    const reason = prompt(`Reason for banning ${u.email}:`) || ''
    await api.post(`/admin/users/${u.id}/ban/`, { reason })
    load()
  }
  const unban = async (u) => {
    await api.post(`/admin/users/${u.id}/unban/`)
    load()
  }

  return (
    <DashboardLayout title="Admin console" nav={ADMIN_NAV}>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">Accounts</h1>

      <div className="my-4 flex gap-2">
        {ROLES.map((r) => (
          <button
            key={r || 'all'}
            onClick={() => setRole(r)}
            className={`rounded-full px-4 py-1.5 text-sm capitalize ${role === r ? 'bg-ink text-paper' : 'bg-paper text-ink border border-line'}`}
          >
            {r || 'all'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-10 text-slate">Loading…</p>
      ) : (
        <div className="overflow-x-auto rounded-bento border border-line bg-paper">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-slate">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{u.full_name}</div>
                    <div className="text-xs text-slate">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 capitalize text-ink">{u.role}</td>
                  <td className="px-4 py-3">
                    {u.is_banned ? (
                      <span className="rounded-full bg-bad/10 px-2 py-0.5 text-xs text-bad" title={u.ban_reason}>
                        Banned
                      </span>
                    ) : (
                      <span className="rounded-full bg-teal/10 px-2 py-0.5 text-xs text-teal">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' &&
                      (u.is_banned ? (
                        <button onClick={() => unban(u)} className="text-teal hover:underline">Unban</button>
                      ) : (
                        <button onClick={() => ban(u)} className="text-bad hover:underline">Ban</button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  )
}
