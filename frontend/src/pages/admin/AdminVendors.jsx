import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import { Button } from '../../components/ui'
import api from '../../lib/api'
import { taka } from '../../lib/format'
import { ADMIN_NAV } from './nav'

const TABS = ['pending', 'approved', 'rejected', '']

export default function AdminVendors() {
  const [status, setStatus] = useState('pending')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const params = status ? { verification_status: status } : {}
    api
      .get('/admin/vendors/', { params })
      .then((r) => setRows(r.data?.results ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false))
  }
  useEffect(load, [status])

  const act = async (id, action) => {
    let reason = ''
    if (action === 'reject') reason = prompt('Reason for rejection (optional):') || ''
    await api.post(`/admin/vendors/${id}/${action}/`, { reason })
    load()
  }

  return (
    <DashboardLayout title="Admin console" nav={ADMIN_NAV}>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">Vendor verification</h1>

      <div className="my-4 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t || 'all'}
            onClick={() => setStatus(t)}
            className={`rounded-full px-4 py-1.5 text-sm capitalize ${status === t ? 'bg-ink text-paper' : 'bg-paper text-ink border border-line'}`}
          >
            {t || 'all'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-10 text-slate">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="rounded-bento border border-dashed border-line bg-paper p-10 text-center text-slate">
          No vendors in this state.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-bento border border-line bg-paper p-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink">{v.business_name}</h3>
                  <span className="rounded-full bg-mist px-2 py-0.5 text-xs capitalize text-slate">{v.verification_status}</span>
                  {v.is_banned && <span className="rounded-full bg-bad/10 px-2 py-0.5 text-xs text-bad">banned</span>}
                </div>
                <p className="text-sm text-slate">{v.owner_name} · {v.email} · ships {taka(v.shipping_rate)}</p>
                {v.description && <p className="mt-1 max-w-xl text-sm text-ink/70">{v.description}</p>}
              </div>
              {v.verification_status === 'pending' && (
                <div className="flex gap-2">
                  <Button className="!px-4 !py-1.5 text-sm" onClick={() => act(v.id, 'approve')}>Approve</Button>
                  <Button variant="line" className="!px-4 !py-1.5 text-sm" onClick={() => act(v.id, 'reject')}>Reject</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
