import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import { Button } from '../../components/ui'
import api from '../../lib/api'
import { taka } from '../../lib/format'
import { ADMIN_NAV } from './nav'

const TABS = ['pending', 'paid', '']

export default function AdminPayouts() {
  const [status, setStatus] = useState('pending')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const load = () => {
    setLoading(true)
    const params = status ? { status } : {}
    api
      .get('/admin/payouts/', { params })
      .then((r) => setRows(r.data?.results ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false))
  }
  useEffect(load, [status])

  const markPaid = async (id) => {
    setBusyId(id)
    try {
      await api.post(`/admin/payouts/${id}/mark_paid/`)
      load()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardLayout title="Admin console" nav={ADMIN_NAV}>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">Payout requests</h1>

      <div className="my-4 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t || 'all'}
            onClick={() => setStatus(t)}
            className={`rounded-full px-4 py-1.5 text-sm capitalize ${status === t ? 'bg-ink text-paper' : 'border border-line bg-paper text-ink'}`}
          >
            {t || 'all'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-10 text-slate">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="rounded-bento border border-dashed border-line bg-paper p-10 text-center text-slate">
          No payout requests here.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-bento border border-line bg-paper">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-slate">
              <tr>
                <th className="px-4 py-3 font-medium">Vendor</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Requested</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{p.business_name}</div>
                    <div className="text-xs text-slate">{p.email}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">{taka(p.amount)}</td>
                  <td className="px-4 py-3 text-slate">{new Date(p.requested_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${p.status === 'paid' ? 'bg-teal/10 text-teal' : 'bg-warn/10 text-warn'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === 'pending' ? (
                      <Button
                        className="!px-4 !py-1.5 text-sm"
                        disabled={busyId === p.id}
                        onClick={() => markPaid(p.id)}
                      >
                        Mark paid
                      </Button>
                    ) : (
                      <span className="text-xs text-slate">
                        {p.paid_at && new Date(p.paid_at).toLocaleDateString()}
                      </span>
                    )}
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
