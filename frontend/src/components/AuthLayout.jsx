import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

/* Split-screen auth shell: form panel on the left, periwinkle panel right. */
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-paper flex">
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="flex w-full flex-col justify-center px-6 py-12 sm:px-12 lg:w-1/2 lg:px-20"
      >
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="text-lg font-bold tracking-tight text-ink">
            Araz
          </Link>
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </motion.div>
      <div className="hidden lg:block lg:w-1/2 p-5">
        <div className="h-full w-full rounded-bento bg-peri" />
      </div>
    </div>
  )
}
