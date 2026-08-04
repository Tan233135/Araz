import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { Button, Field, Input, Alert } from '../components/ui'
import { taka } from '../lib/format'

export default function Checkout() {
  const { user } = useAuth()
  const { cart, refresh } = useCart()

  const [form, setForm] = useState({
    shipping_name: user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : '',
    shipping_phone: user?.phone || '',
    shipping_address: '',
    shipping_city: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (cart.items.length === 0) return <Navigate to="/cart" replace />

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const vendorIds = new Set(cart.items.map((i) => i.vendor_id))
  const shipping = [...vendorIds].reduce((s, id) => {
    const item = cart.items.find((i) => i.vendor_id === id)
    return s + Number(item.vendor_shipping)
  }, 0)
  const subtotal = Number(cart.subtotal)
  const total = subtotal + shipping

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      // 1. Turn the cart into a pending order.
      const { data: order } = await api.post('/checkout/', form)
      // 2. Ask the backend to open an aamarPay session for it.
      const { data: pay } = await api.post('/payments/initiate/', { order_id: order.id })
      // 3. Cart is now consumed; hand the browser to the hosted payment page.
      await refresh()
      window.location.href = pay.payment_url
    } catch (err) {
      const data = err.response?.data
      setError(data?.detail || 'Could not start checkout. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight text-ink">Checkout</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form onSubmit={submit} className="rounded-bento border border-line bg-paper p-6">
          <h2 className="mb-4 text-lg font-bold text-ink">Shipping details</h2>
          {error && <Alert>{error}</Alert>}
          <Field label="Full name">
            <Input name="shipping_name" required value={form.shipping_name} onChange={onChange} />
          </Field>
          <Field label="Phone">
            <Input name="shipping_phone" required value={form.shipping_phone} onChange={onChange} />
          </Field>
          <Field label="Address">
            <textarea
              name="shipping_address"
              required
              rows={3}
              value={form.shipping_address}
              onChange={onChange}
              className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-ink outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20"
            />
          </Field>
          <Field label="City">
            <Input name="shipping_city" required value={form.shipping_city} onChange={onChange} />
          </Field>
          <Button type="submit" full disabled={busy}>
            {busy ? 'Redirecting to payment…' : `Pay ${taka(total)} with aamarPay`}
          </Button>
          <p className="mt-2 text-center text-xs text-slate">
            You’ll be taken to aamarPay’s secure sandbox to complete payment.
          </p>
        </form>

        <aside className="h-max rounded-bento border border-line bg-paper p-5">
          <h2 className="mb-3 text-lg font-bold text-ink">Your order</h2>
          <ul className="space-y-2 text-sm">
            {cart.items.map((it) => (
              <li key={it.id} className="flex justify-between gap-2">
                <span className="min-w-0 truncate text-ink">
                  {it.quantity}× <Link to={`/products/${it.slug}`} className="hover:text-teal">{it.name}</Link>
                </span>
                <span className="shrink-0 text-slate">{taka(it.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate">Subtotal</dt>
              <dd className="text-ink">{taka(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate">Shipping ({vendorIds.size} seller{vendorIds.size === 1 ? '' : 's'})</dt>
              <dd className="text-ink">{taka(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
              <dt className="text-ink">Total</dt>
              <dd className="text-ink">{taka(total)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}
