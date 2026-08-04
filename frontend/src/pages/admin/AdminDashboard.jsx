import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import { Button, Input } from '../../components/ui'
import api from '../../lib/api'
import { taka } from '../../lib/format'
import { ADMIN_NAV } from './nav'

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

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [pct, setPct] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const load = () => {
    api.get('/admin/dashboard/').then((r) => {
      setData(r.data)
      setPct(String(r.data.commission_percentage))
    })
  }
  useEffect(load, [])

  const saveCommission = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    try {
      await api.patch('/admin/settings/', { commission_percentage: Number(pct) })
      setSaved(true)
      load()
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout title="Admin console" nav={ADMIN_NAV}>
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight text-ink">Dashboard</h1>

      {!data ? (
        <p className="py-10 text-slate">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Total revenue (paid)" value={taka(data.total_sales)} tone="pine" />
            <Stat label="Commission earned" value={taka(data.total_commission)} tone="teal" />
            <Stat label="Paid orders" value={`${data.paid_orders} / ${data.total_orders}`} />
            <Stat label="Active vendors" value={data.vendor_count} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
            {/* Top vendors */}
            <div className="rounded-bento border border-line bg-paper p-5">
              <h2 className="mb-3 text-lg font-bold text-ink">Top vendors</h2>
              {data.top_vendors.length === 0 ? (
                <p className="text-sm text-slate">No sales yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-left text-slate">
                    <tr>
                      <th className="pb-2 font-medium">Vendor</th>
                      <th className="pb-2 text-right font-medium">Sales</th>
                      <th className="pb-2 text-right font-medium">Net earnings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.top_vendors.map((v) => (
                      <tr key={v.id} className="border-t border-line">
                        <td className="py-2 font-medium text-ink">{v.business_name}</td>
                        <td className="py-2 text-right text-ink">{taka(v.sales)}</td>
                        <td className="py-2 text-right text-teal">{taka(v.earnings)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Commission + alerts */}
            <div className="space-y-4">
              <form onSubmit={saveCommission} className="rounded-bento border border-line bg-paper p-5">
                <h2 className="text-lg font-bold text-ink">Commission rate</h2>
                <p className="mt-1 text-sm text-slate">Applied to every order split.</p>
                <div className="mt-3 flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={pct}
                    onChange={(e) => setPct(e.target.value)}
                    className="w-24"
                  />
                  <span className="text-ink">%</span>
                  <Button type="submit" className="!px-4 !py-2 text-sm" disabled={saving}>
                    {saved ? 'Saved ✓' : 'Save'}
                  </Button>
                </div>
              </form>

              {(data.pending_vendors > 0 || data.flagged_orders > 0) && (
                <div className="rounded-bento border border-line bg-paper p-5 text-sm">
                  <h2 className="mb-2 text-lg font-bold text-ink">Needs attention</h2>
                  {data.pending_vendors > 0 && (
                    <p className="text-ink">
                      {data.pending_vendors} vendor application{data.pending_vendors === 1 ? '' : 's'} pending
                    </p>
                  )}
                  {data.flagged_orders > 0 && (
                    <p className="text-bad">{data.flagged_orders} flagged order{data.flagged_orders === 1 ? '' : 's'}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
