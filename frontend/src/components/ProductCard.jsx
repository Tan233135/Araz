import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { taka } from '../lib/format'

export default function ProductCard({ product }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Link
        to={`/products/${product.slug}`}
        className="group block overflow-hidden rounded-bento border border-line bg-paper transition hover:shadow-md"
      >
        <div className="aspect-square overflow-hidden bg-stone">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-stone text-slate">
              <span className="font-mono text-xs">no image</span>
            </div>
          )}
        </div>
        <div className="p-3">
          <p className="truncate text-xs text-slate">{product.vendor_name}</p>
          <h3 className="mt-0.5 truncate text-sm font-medium text-ink">{product.name}</h3>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="font-semibold text-ink">{taka(product.price)}</span>
            {Number(product.vendor_rating) > 0 && (
              <span className="text-xs text-slate">★ {Number(product.vendor_rating).toFixed(1)}</span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
