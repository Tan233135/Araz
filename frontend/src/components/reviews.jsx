import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Button, Alert } from './ui'

/* Static star row for displaying a rating (supports halves visually via fill). */
export function Stars({ value = 0, size = 'text-sm' }) {
  const rounded = Math.round(Number(value))
  return (
    <span className={`${size} tracking-tight text-teal`} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rounded ? 'text-teal' : 'text-stone2'}>
          ★
        </span>
      ))}
    </span>
  )
}

/* Interactive star picker for the review form. */
function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex gap-1 text-2xl" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          className={(hover || value) >= n ? 'text-teal' : 'text-stone2'}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

/* One review card. */
function ReviewItem({ review }) {
  return (
    <li className="rounded-bento border border-line bg-paper p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink">{review.customer_name}</span>
        <Stars value={review.rating} />
      </div>
      {review.comment && <p className="mt-2 text-sm text-ink/80">{review.comment}</p>}
      <p className="mt-2 text-[11px] text-slate">
        {new Date(review.created_at).toLocaleDateString()}
      </p>
    </li>
  )
}

/*
  Reviews block for a product or vendor storefront.
  Pass exactly one of `product` (id) or `vendor` (id). `title` labels the section.
*/
export default function Reviews({ product, vendor, title = 'Reviews' }) {
  const { user } = useAuth()
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  const target = product ? { product } : { vendor }
  const key = product ? `product=${product}` : `vendor=${vendor}`

  const load = () => {
    setLoading(true)
    api
      .get('/reviews/', { params: target })
      .then((r) => setReviews(r.data))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false))
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [key])

  return (
    <section className="mt-10">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
        <span className="text-sm text-slate">{reviews.length} review{reviews.length === 1 ? '' : 's'}</span>
      </div>

      {/* The server enforces purchase + one-review-per-target and surfaces a
          clear message if the customer hasn't bought or already reviewed. */}
      {user?.role === 'customer' && <ReviewForm target={target} onDone={load} />}
      {!user && (
        <p className="mb-4 rounded-bento border border-line bg-mist px-4 py-3 text-sm text-slate">
          <Link to="/login" className="font-semibold text-teal">Sign in</Link> as a customer
          to leave a review after purchasing.
        </p>
      )}

      {loading ? (
        <p className="py-8 text-center text-slate">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="py-8 text-center text-slate">No reviews yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {reviews.map((r) => (
            <ReviewItem key={r.id} review={r} />
          ))}
        </ul>
      )}
    </section>
  )
}

function ReviewForm({ target, onDone }) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (rating < 1) {
      setError('Please pick a star rating.')
      return
    }
    setSubmitting(true)
    try {
      await api.post('/reviews/', { ...target, rating, comment })
      setOk(true)
      setOpen(false)
      setRating(0)
      setComment('')
      onDone()
    } catch (err) {
      const data = err.response?.data
      const msg =
        data?.non_field_errors?.[0] ||
        data?.detail ||
        (typeof data === 'string' ? data : null) ||
        'Could not submit your review.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (ok) return <Alert tone="ok">Thanks — your review has been posted.</Alert>

  if (!open)
    return (
      <div className="mb-4">
        <Button variant="line" className="!px-4 !py-2 text-sm" onClick={() => setOpen(true)}>
          Write a review
        </Button>
      </div>
    )

  return (
    <form onSubmit={submit} className="mb-6 rounded-bento border border-line bg-paper p-4">
      {error && <Alert tone="bad">{error}</Alert>}
      <StarPicker value={rating} onChange={setRating} />
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Share what you thought (optional)…"
        rows={3}
        className="mt-3 w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-ink outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20 placeholder:text-slate"
      />
      <div className="mt-3 flex gap-2">
        <Button type="submit" className="!px-4 !py-2 text-sm" disabled={submitting}>
          {submitting ? 'Posting…' : 'Post review'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="!px-4 !py-2 text-sm"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
      <p className="mt-2 text-xs text-slate">
        You can only review something you have purchased.
      </p>
    </form>
  )
}
