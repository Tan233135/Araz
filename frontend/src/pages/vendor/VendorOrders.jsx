import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import api from '../../lib/api'
import { shipLabel, shipTone, taka } from '../../lib/format'

const NAV = [
  { to: '/vendor', label: 'Products', end: true },
  { to: '/vendor/orders', label: 'Orders' },
  { to: '/vendor/earnings', label: 'Earnings' },
  { to: '/vendor/settings', label: 'Store settings' },
]

const NEXT = { placed: 'shipped', shipped: 'delivered' }
const NEXT_LABEL = { placed: 'Mark shipped', shipped: 'Mark delivered' }

export default function VendorOrders() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const load = () => {
    setLoading(true)
    api
      .get('/vendor/orders/')
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const advance = async (item) => {
    const next = NEXT[item.shipping_status]
    if (!next) return
    setBusyId(item.id)
    try {
      await api.patch(`/vendor/orders/${item.id}/`, { shipping_status: next })
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, shipping_status: next } : it)),
      )
    } finally {
      setBusyId(null)
    }
  }

  const earnings = items.reduce((s, it) => s + Number(it.vendor_earning), 0)

  return (
    <DashboardLayout title="Vendor dashboard" nav={NAV}>
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Orders</h1>
        <p className="text-sm text-slate">
          {items.length} sold item{items.length === 1 ? '' : 's'} · net earnings {taka(earnings)}
        </p>
      </div>

      {loading ? (
        <p className="py-16 text-center text-slate">Loading…</p>
      ) : items.length === 0 ? (
        <div className="rounded-bento border border-dashed border-line bg-paper p-10 text-center text-slate">
          No orders yet. Paid orders containing your products will appear here.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-bento border border-line bg-paper">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-slate">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Earning</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 text-ink">#{it.order_id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{it.product_name}</div>
                    <div className="text-xs text-slate">{it.quantity} × {taka(it.price)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-ink">{it.customer_name}</div>
                    <div className="text-xs text-slate">{it.shipping_city}</div>
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">{taka(it.vendor_earning)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${shipTone[it.shipping_status]}`}>
                      {shipLabel[it.shipping_status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {NEXT[it.shipping_status] ? (
                      <button
                        onClick={() => advance(it)}
                        disabled={busyId === it.id}
                        className="text-teal hover:underline disabled:opacity-50"
                      >
                        {NEXT_LABEL[it.shipping_status]}
                      </button>
                    ) : (
                      <span className="text-xs text-slate">Done</span>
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
