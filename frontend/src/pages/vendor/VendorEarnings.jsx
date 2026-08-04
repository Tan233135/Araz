import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import { Button, Alert } from '../../components/ui'
import api from '../../lib/api'
import { taka } from '../../lib/format'

const NAV = [
  { to: '/vendor', label: 'Products', end: true },
  { to: '/vendor/orders', label: 'Orders' },
  { to: '/vendor/earnings', label: 'Earnings' },
  { to: '/vendor/settings', label: 'Store settings' },
]

function Stat({ label, value, tone = 'paper' }) {
  const tones = {
    paper: 'bg-paper border border-line text-ink',
    pine: 'bg-pine text-paper',
    teal: 'bg-teal text-paper',
  }
  return (
    <div className={`rounded-bento p-5 ${tones[tone]}`}>
      <p className={`text-xs ${tone === 'paper' ? 'text-slate' : 'text-paper/70'}`}>{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight">{value}</p>
    </div>
  )
}

export default function VendorEarnings() {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  const load = () => api.get('/vendor/earnings/').then((r) => setData(r.data)).catch(() => {})
  useEffect(() => { load() }, [])

  const requestPayout = async () => {
    setBusy(true)
    setMsg(null)
    try {
      await api.post('/vendor/payouts/')
      setMsg({ tone: 'ok', text: 'Payout requested. An admin will process it shortly.' })
      load()
    } catch (err) {
      setMsg({ tone: 'bad', text: err.response?.data?.detail || 'Could not request payout.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardLayout title="Vendor dashboard" nav={NAV}>
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight text-ink">Earnings</h1>

      {!data ? (
        <p className="py-10 text-slate">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Gross sales" value={taka(data.gross_sales)} tone="pine" />
            <Stat label="Commission deducted" value={taka(data.commission)} />
            <Stat label="Net earnings" value={taka(data.net_earnings)} tone="teal" />
            <Stat label="Available to withdraw" value={taka(data.available)} />
          </div>

          {msg && <div className="mt-4"><Alert tone={msg.tone}>{msg.text}</Alert></div>}

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-bento border border-line bg-paper p-5">
            <div className="flex-1">
              <p className="text-sm text-ink">
                Available balance: <span className="font-bold">{taka(data.available)}</span>
              </p>
              <p className="text-xs text-slate">
                {taka(data.paid_out)} paid out · {taka(data.pending_payout)} pending ·
                {' '}{data.order_count} order{data.order_count === 1 ? '' : 's'}
              </p>
            </div>
            <Button disabled={busy || Number(data.available) <= 0} onClick={requestPayout}>
              {busy ? 'Requesting…' : 'Request payout'}
            </Button>
          </div>

          <h2 className="mb-3 mt-6 text-lg font-bold text-ink">Payout history</h2>
          {data.payouts.length === 0 ? (
            <p className="text-sm text-slate">No payout requests yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-bento border border-line bg-paper">
              <table className="w-full text-sm">
                <thead className="border-b border-line text-left text-slate">
                  <tr>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Requested</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {data.payouts.map((p) => (
                    <tr key={p.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 font-semibold text-ink">{taka(p.amount)}</td>
                      <td className="px-4 py-3 text-slate">{new Date(p.requested_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${p.status === 'paid' ? 'bg-teal/10 text-teal' : 'bg-warn/10 text-warn'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate">
                        {p.paid_at ? new Date(p.paid_at).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}
