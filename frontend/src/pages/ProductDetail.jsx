import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { Button } from '../components/ui'
import Reviews, { Stars } from '../components/reviews'
import { badgeLabel, taka } from '../lib/format'

export default function ProductDetail() {
  const { slug } = useParams()
  const { user } = useAuth()
  const { addItem } = useCart()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [status, setStatus] = useState('loading')
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    setStatus('loading')
    api
      .get(`/catalog/products/${slug}/`)
      .then((r) => {
        setProduct(r.data)
        setStatus('ready')
      })
      .catch(() => setStatus('missing'))
  }, [slug])

  const canBuy = user?.role === 'customer'

  const handleAdd = async (goToCart) => {
    // Guests are sent to sign in; vendors/admins can't shop.
    if (!user) return navigate('/login', { state: { from: { pathname: `/products/${slug}` } } })
    if (!canBuy) return
    setAdding(true)
    try {
      await addItem(product.id, 1)
      if (goToCart) navigate('/cart')
      else {
        setAdded(true)
        setTimeout(() => setAdded(false), 2000)
      }
    } finally {
      setAdding(false)
    }
  }

  if (status === 'loading') return <p className="py-16 text-center text-slate">Loading…</p>
  if (status === 'missing')
    return (
      <div className="py-16 text-center">
        <p className="text-slate">This product is no longer available.</p>
        <Link to="/products" className="mt-2 inline-block font-semibold text-teal">
          Back to browsing
        </Link>
      </div>
    )

  return (
    <>
    <div className="grid gap-8 md:grid-cols-2">
      <div className="aspect-square overflow-hidden rounded-bento border border-line bg-stone">
        {product.image ? (
          <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-slate">
            <span className="font-mono text-sm">no image</span>
          </div>
        )}
      </div>

      <div>
        {product.category && (
          <span className="font-mono text-[11px] uppercase tracking-wide text-slate">
            {product.category.name}
          </span>
        )}
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">{product.name}</h1>

        {product.review_count > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <Stars value={product.review_avg} />
            <span className="text-sm text-slate">
              {Number(product.review_avg).toFixed(1)} · {product.review_count} review
              {product.review_count === 1 ? '' : 's'}
            </span>
          </div>
        )}

        <Link
          to={`/store/${product.vendor_id}`}
          className="mt-2 inline-flex items-center gap-2 text-sm text-slate hover:text-teal"
        >
          <span className="font-medium text-ink">{product.vendor_name}</span>
          {Number(product.vendor_rating) > 0 && <span>★ {Number(product.vendor_rating).toFixed(1)}</span>}
          <span className="rounded-full bg-peri/40 px-2 py-0.5 text-[11px] text-peri-dk">
            {badgeLabel[product.vendor_badge] || 'Seller'}
          </span>
        </Link>

        <p className="mt-4 text-3xl font-bold text-ink">{taka(product.price)}</p>
        <p className="mt-1 text-sm text-slate">
          {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
        </p>

        <p className="mt-4 whitespace-pre-line text-ink/80">{product.description || 'No description provided.'}</p>

        <div className="mt-6 flex gap-3">
          <Button disabled={product.stock === 0 || adding} onClick={() => handleAdd(false)}>
            {added ? 'Added ✓' : 'Add to cart'}
          </Button>
          <Button variant="line" disabled={product.stock === 0 || adding} onClick={() => handleAdd(true)}>
            Buy now
          </Button>
        </div>
        {user && !canBuy && (
          <p className="mt-2 text-xs text-slate">Shopping is available on customer accounts.</p>
        )}

        <dl className="mt-8 space-y-3 rounded-bento border border-line bg-paper p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate">Shipping</dt>
            <dd className="text-ink">{taka(product.shipping_rate)} · dispatched by {product.vendor_name}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-slate">Return policy</dt>
            <dd className="text-right text-ink">{product.return_policy || 'Contact seller.'}</dd>
          </div>
        </dl>
      </div>
    </div>

    <Reviews product={product.id} title="Product reviews" />
    </>
  )
}
