import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import { Button } from '../../components/ui'
import api from '../../lib/api'
import { taka } from '../../lib/format'
import { ADMIN_NAV } from './nav'

export default function AdminDisputes() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const load = () => {
    setLoading(true)
    api
      .get('/admin/disputes/')
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const resolve = async (id) => {
    setBusyId(id)
    try {
      await api.post(`/admin/disputes/${id}/resolve/`)
      load()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardLayout title="Admin console" nav={ADMIN_NAV}>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">Disputes</h1>
      <p className="mb-4 text-sm text-slate">Orders flagged by a customer or a vendor.</p>

      {loading ? (
        <p className="py-10 text-slate">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="rounded-bento border border-dashed border-line bg-paper p-10 text-center text-slate">
          No open disputes. 🎉
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((o) => (
            <div key={o.id} className="rounded-bento border border-line bg-paper p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">Order #{o.id}</span>
                    <span className="rounded-full bg-bad/10 px-2 py-0.5 text-xs text-bad">flagged</span>
                  </div>
                  <p className="mt-1 text-sm text-slate">
                    {o.customer_name} · {o.customer_email} · {taka(o.total)}
                  </p>
                  <p className="mt-2 rounded-lg bg-mist px-3 py-2 text-sm text-ink">
                    “{o.flag_reason || 'No reason provided.'}”
                  </p>
                  <p className="mt-2 text-xs text-slate">
                    {o.items.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}
                  </p>
                </div>
                <Button
                  className="!px-4 !py-1.5 text-sm"
                  disabled={busyId === o.id}
                  onClick={() => resolve(o.id)}
                >
                  Mark resolved
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
