import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../lib/api'
import ProductCard from '../components/ProductCard'

export default function Home() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])

  useEffect(() => {
    api.get('/catalog/products/').then((r) => setProducts(r.data?.results ?? [])).catch(() => {})
    api.get('/catalog/categories/').then((r) => setCategories(Array.isArray(r.data) ? r.data : [])).catch(() => {})
  }, [])

  return (
    <div className="space-y-10">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="overflow-hidden rounded-bento bg-peri p-8 sm:p-12"
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-peri-dk">
          Many stores · one cart
        </p>
        <h1 className="mt-3 max-w-xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Shop independent Bangladeshi stores in one place.
        </h1>
        <p className="mt-3 max-w-lg text-ink/70">
          Browse products from every vendor, check out once, and track it all together.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-block rounded-full bg-ink px-6 py-3 font-medium text-paper transition hover:opacity-90"
        >
          Start browsing
        </Link>
      </motion.section>

      {/* Categories */}
      {categories.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-ink">Shop by category</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                to={`/products?category=${c.slug}`}
                className="rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink transition hover:border-teal hover:text-teal"
              >
                {c.name} <span className="text-slate">· {c.product_count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured products */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-ink">Fresh finds</h2>
          <Link to="/products" className="text-sm font-medium text-teal">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  )
}
