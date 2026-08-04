import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import { Button } from '../components/ui'
import { payLabel, taka } from '../lib/format'

const payTone = {
  paid: 'bg-teal/10 text-teal',
  pending: 'bg-warn/10 text-warn',
  failed: 'bg-bad/10 text-bad',
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/orders/')
      .then((r) => setOrders(r.data))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="py-16 text-center text-slate">Loading…</p>

  if (orders.length === 0)
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">No orders yet</h1>
        <p className="mt-2 text-slate">When you buy something it’ll show up here.</p>
        <Link to="/products" className="mt-4 inline-block">
          <Button>Browse products</Button>
        </Link>
      </div>
    )

  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight text-ink">Your orders</h1>
      <div className="space-y-3">
        {orders.map((o) => (
          <Link
            key={o.id}
            to={`/orders/${o.id}`}
            className="flex items-center justify-between rounded-bento border border-line bg-paper p-4 transition hover:shadow-md"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-ink">Order #{o.id}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${payTone[o.payment_status]}`}>
                  {payLabel[o.payment_status]}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate">
                {o.items.length} item{o.items.length === 1 ? '' : 's'} ·{' '}
                {new Date(o.created_at).toLocaleDateString()}
                {o.payment_status === 'paid' && ` · ${o.status}`}
              </p>
            </div>
            <span className="font-bold text-ink">{taka(o.total)}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
