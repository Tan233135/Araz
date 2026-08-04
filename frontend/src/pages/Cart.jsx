import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { Button } from '../components/ui'
import { taka } from '../lib/format'

/* Group cart items by vendor so shipping (charged once per vendor) is clear. */
function groupByVendor(items) {
  const groups = {}
  for (const it of items) {
    if (!groups[it.vendor_id]) {
      groups[it.vendor_id] = {
        vendor_id: it.vendor_id,
        vendor_name: it.vendor_name,
        shipping: Number(it.vendor_shipping),
        items: [],
      }
    }
    groups[it.vendor_id].items.push(it)
  }
  return Object.values(groups)
}

export default function Cart() {
  const { cart, updateItem, removeItem, loading } = useCart()
  const navigate = useNavigate()

  if (loading) return <p className="py-16 text-center text-slate">Loading…</p>

  if (cart.items.length === 0)
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Your cart is empty</h1>
        <p className="mt-2 text-slate">Browse the marketplace and add something you like.</p>
        <Link to="/products" className="mt-4 inline-block">
          <Button>Start shopping</Button>
        </Link>
      </div>
    )

  const groups = groupByVendor(cart.items)
  const subtotal = Number(cart.subtotal)
  const shipping = groups.reduce((s, g) => s + g.shipping, 0)
  const total = subtotal + shipping

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="mb-4 text-2xl font-extrabold tracking-tight text-ink">Your cart</h1>
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.vendor_id} className="rounded-bento border border-line bg-paper">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-sm">
                <Link to={`/store/${g.vendor_id}`} className="font-medium text-ink hover:text-teal">
                  {g.vendor_name}
                </Link>
                <span className="text-slate">Shipping {taka(g.shipping)}</span>
              </div>
              <ul>
                {g.items.map((it) => (
                  <li key={it.id} className="flex gap-3 px-4 py-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-stone">
                      {it.image ? (
                        <img src={it.image} alt={it.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full place-items-center font-mono text-[10px] text-slate">
                          no image
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/products/${it.slug}`} className="block truncate font-medium text-ink hover:text-teal">
                        {it.name}
                      </Link>
                      <p className="text-sm text-slate">{taka(it.price)} each</p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <div className="flex items-center rounded-full border border-line">
                          <button
                            onClick={() => updateItem(it.id, it.quantity - 1)}
                            className="px-3 py-1 text-ink hover:text-teal"
                            aria-label="Decrease"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-sm">{it.quantity}</span>
                          <button
                            onClick={() => updateItem(it.id, Math.min(it.quantity + 1, it.stock))}
                            disabled={it.quantity >= it.stock}
                            className="px-3 py-1 text-ink hover:text-teal disabled:opacity-40"
                            aria-label="Increase"
                          >
                            +
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-ink">{taka(it.line_total)}</span>
                          <button
                            onClick={() => removeItem(it.id)}
                            className="text-sm text-bad hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Summary */}
      <aside className="h-max rounded-bento border border-line bg-paper p-5 lg:sticky lg:top-24">
        <h2 className="mb-3 text-lg font-bold text-ink">Order summary</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate">Subtotal</dt>
            <dd className="text-ink">{taka(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate">Shipping ({groups.length} seller{groups.length === 1 ? '' : 's'})</dt>
            <dd className="text-ink">{taka(shipping)}</dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-3 text-base font-bold">
            <dt className="text-ink">Total</dt>
            <dd className="text-ink">{taka(total)}</dd>
          </div>
        </dl>
        <Button full className="mt-4" onClick={() => navigate('/checkout')}>
          Proceed to checkout
        </Button>
        <p className="mt-2 text-center text-xs text-slate">Secure payment via aamarPay</p>
      </aside>
    </div>
  )
}
