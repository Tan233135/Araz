import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../lib/api'
import ProductCard from '../components/ProductCard'

export default function Products() {
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''
  const category = params.get('category') || ''
  const ordering = params.get('ordering') || ''

  const [categories, setCategories] = useState([])
  const [data, setData] = useState({ results: [], count: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/catalog/categories/').then((r) => setCategories(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const query = {}
    if (search) query.search = search
    if (category) query.category = category
    if (ordering) query.ordering = ordering
    api
      .get('/catalog/products/', { params: query })
      .then((r) => setData({ results: r.data?.results ?? [], count: r.data?.count ?? 0 }))
      .catch(() => setData({ results: [], count: 0 }))
      .finally(() => setLoading(false))
  }, [search, category, ordering])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      {/* Filters */}
      <aside className="space-y-6">
        <div>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate">Category</h2>
          <ul className="space-y-1 text-sm">
            <li>
              <button
                onClick={() => setParam('category', '')}
                className={`w-full rounded-lg px-3 py-1.5 text-left ${!category ? 'bg-teal text-paper' : 'text-ink hover:bg-stone'}`}
              >
                All products
              </button>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => setParam('category', c.slug)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left ${category === c.slug ? 'bg-teal text-paper' : 'text-ink hover:bg-stone'}`}
                >
                  <span>{c.name}</span>
                  <span className="text-xs opacity-70">{c.product_count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate">Sort</h2>
          <select
            value={ordering}
            onChange={(e) => setParam('ordering', e.target.value)}
            className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-teal"
          >
            <option value="">Newest</option>
            <option value="price">Price: low to high</option>
            <option value="-price">Price: high to low</option>
          </select>
        </div>
      </aside>

      {/* Results */}
      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            {search ? `Results for “${search}”` : 'All products'}
          </h1>
          <span className="text-sm text-slate">{data.count} items</span>
        </div>
        {loading ? (
          <p className="py-16 text-center text-slate">Loading…</p>
        ) : data.results.length === 0 ? (
          <p className="py-16 text-center text-slate">No products match your search.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {data.results.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
