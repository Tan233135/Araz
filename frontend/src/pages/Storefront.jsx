import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../lib/api'
import ProductCard from '../components/ProductCard'
import Reviews, { Stars } from '../components/reviews'
import { badgeLabel, taka } from '../lib/format'

export default function Storefront() {
  const { id } = useParams()
  const [vendor, setVendor] = useState(null)
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    setStatus('loading')
    Promise.all([
      api.get(`/vendors/${id}/`),
      api.get('/catalog/products/', { params: { vendor: id } }),
    ])
      .then(([v, p]) => {
        setVendor(v.data)
        setProducts(p.data?.results ?? (Array.isArray(p.data) ? p.data : []))
        setStatus('ready')
      })
      .catch(() => setStatus('missing'))
  }, [id])

  if (status === 'loading') return <p className="py-16 text-center text-slate">Loading…</p>
  if (status === 'missing')
    return (
      <div className="py-16 text-center">
        <p className="text-slate">This storefront isn’t available.</p>
        <Link to="/products" className="mt-2 inline-block font-semibold text-teal">
          Back to browsing
        </Link>
      </div>
    )

  return (
    <div>
      {/* Storefront header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="overflow-hidden rounded-bento border border-line bg-pine text-paper"
      >
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <span className="rounded-full bg-peri/30 px-2.5 py-0.5 text-[11px] font-medium text-peri">
              {badgeLabel[vendor.badge_level] || 'Seller'}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{vendor.business_name}</h1>
            {vendor.description && (
              <p className="mt-2 max-w-xl text-sm text-paper/70">{vendor.description}</p>
            )}
            <div className="mt-3 flex items-center gap-2 text-sm text-paper/80">
              <Stars value={vendor.avg_rating} />
              <span>
                {Number(vendor.avg_rating) > 0
                  ? `${Number(vendor.avg_rating).toFixed(1)} · ${vendor.rating_count} rating${vendor.rating_count === 1 ? '' : 's'}`
                  : 'No ratings yet'}
              </span>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:text-right">
            <div>
              <dt className="text-paper/60">Products</dt>
              <dd className="text-lg font-semibold">{vendor.product_count}</dd>
            </div>
            <div>
              <dt className="text-paper/60">Shipping</dt>
              <dd className="text-lg font-semibold">{taka(vendor.shipping_rate)}</dd>
            </div>
          </dl>
        </div>
        {vendor.return_policy && (
          <div className="border-t border-paper/10 px-6 py-3 text-xs text-paper/70 sm:px-8">
            <span className="font-medium text-paper/90">Return policy:</span> {vendor.return_policy}
          </div>
        )}
      </motion.div>

      {/* Products */}
      <section className="mt-8">
        <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">
          Products from {vendor.business_name}
        </h2>
        {products.length === 0 ? (
          <p className="py-8 text-center text-slate">This seller has no products listed yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Vendor reviews */}
      <Reviews vendor={vendor.id} title={`Seller reviews for ${vendor.business_name}`} />
    </div>
  )
}
