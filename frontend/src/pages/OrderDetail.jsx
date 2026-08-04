import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import api from '../lib/api'
import { Button, Alert } from '../components/ui'
import { payLabel, shipLabel, shipTone, taka } from '../lib/format'

function groupByVendor(items) {
  const groups = {}
  for (const it of items) {
    const key = it.vendor || 'x'
    if (!groups[key]) groups[key] = { vendor: it.vendor, vendor_name: it.vendor_name, items: [] }
    groups[key].items.push(it)
  }
  return Object.values(groups)
}

const redirectBanner = {
  paid: { tone: 'ok', msg: 'Payment successful — your order is confirmed.' },
  failed: { tone: 'bad', msg: 'Payment failed. You can try paying again below.' },
  cancelled: { tone: 'warn', msg: 'Payment was cancelled. Your order is still awaiting payment.' },
}

export default function OrderDetail() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const redirectStatus = params.get('status')

  const [order, setOrder] = useState(null)
  const [state, setState] = useState('loading')
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')
  const [flagged, setFlagged] = useState(false)

  useEffect(() => {
    api
      .get(`/orders/${id}/`)
      .then((r) => {
        setOrder(r.data)
        setFlagged(r.data.is_flagged)
        setState('ready')
      })
      .catch(() => setState('missing'))
  }, [id])

  const reportProblem = async () => {
    const reason = prompt('What went wrong with this order?') || ''
    if (!reason.trim()) return
    try {
      await api.post(`/orders/${id}/flag/`, { reason })
      setFlagged(true)
    } catch {
      setError('Could not submit your report.')
    }
  }

  const payNow = async () => {
    setError('')
    setPaying(true)
    try {
      const { data } = await api.post('/payments/initiate/', { order_id: order.id })
      window.location.href = data.payment_url
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not start payment.')
      setPaying(false)
    }
  }

  if (state === 'loading') return <p className="py-16 text-center text-slate">Loading…</p>
  if (state === 'missing')
    return (
      <div className="py-16 text-center">
        <p className="text-slate">Order not found.</p>
        <Link to="/orders" className="mt-2 inline-block font-semibold text-teal">Your orders</Link>
      </div>
    )

  const banner = redirectStatus && redirectBanner[redirectStatus]
  const groups = groupByVendor(order.items)
  const pending = order.payment_status === 'pending'

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Order #{order.id}</h1>
        <Link to="/orders" className="text-sm text-teal hover:underline">All orders</Link>
      </div>

      {banner && <Alert tone={banner.tone}>{banner.msg}</Alert>}
      {error && <Alert tone="bad">{error}</Alert>}

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-mist px-3 py-1 text-ink">
          {payLabel[order.payment_status]}
        </span>
        {order.payment_status === 'paid' && (
          <span className="rounded-full bg-mist px-3 py-1 text-ink">Order status: {order.status}</span>
        )}
        <span className="text-slate">Placed {new Date(order.created_at).toLocaleString()}</span>
      </div>

      {flagged ? (
        <div className="mb-5 rounded-bento border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn">
          You’ve reported a problem with this order. An admin is reviewing it.
        </div>
      ) : (
        order.payment_status === 'paid' && (
          <button onClick={reportProblem} className="mb-5 text-sm text-bad hover:underline">
            Report a problem with this order
          </button>
        )
      )}

      {pending && (
        <div className="mb-5 rounded-bento border border-line bg-paper p-4">
          <p className="text-sm text-ink">This order is awaiting payment.</p>
          <Button className="mt-3" disabled={paying} onClick={payNow}>
            {paying ? 'Redirecting…' : `Complete payment · ${taka(order.total)}`}
          </Button>
        </div>
      )}

      {/* Items grouped by vendor */}
      <div className="space-y-4">
        {groups.map((g) => (
          <div key={g.vendor ?? 'x'} className="rounded-bento border border-line bg-paper">
            <div className="border-b border-line px-4 py-2.5 text-sm font-medium text-ink">
              {g.vendor ? (
                <Link to={`/store/${g.vendor}`} className="hover:text-teal">{g.vendor_name}</Link>
              ) : (
                g.vendor_name || 'Seller'
              )}
            </div>
            <ul>
              {g.items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-stone">
                    {it.image ? (
                      <img src={it.image} alt={it.product_name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center font-mono text-[10px] text-slate">no image</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{it.product_name}</p>
                    <p className="text-sm text-slate">{it.quantity} × {taka(it.price)}</p>
                  </div>
                  {order.payment_status === 'paid' && (
                    <span className={`rounded-full px-2 py-0.5 text-xs ${shipTone[it.shipping_status]}`}>
                      {shipLabel[it.shipping_status]}
                    </span>
                  )}
                  <span className="w-20 text-right font-semibold text-ink">{taka(it.line_total)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Totals + address */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-bento border border-line bg-paper p-4 text-sm">
          <h2 className="mb-2 font-bold text-ink">Delivery</h2>
          <p className="text-ink">{order.shipping_name}</p>
          <p className="text-slate">{order.shipping_phone}</p>
          <p className="text-slate">{order.shipping_address}, {order.shipping_city}</p>
        </div>
        <dl className="rounded-bento border border-line bg-paper p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate">Subtotal</dt>
            <dd className="text-ink">{taka(order.subtotal)}</dd>
          </div>
          <div className="mt-2 flex justify-between">
            <dt className="text-slate">Shipping</dt>
            <dd className="text-ink">{taka(order.shipping_total)}</dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-2 text-base font-bold">
            <dt className="text-ink">Total</dt>
            <dd className="text-ink">{taka(order.total)}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
