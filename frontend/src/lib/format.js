export const taka = (value) =>
  `৳${Number(value).toLocaleString('en-BD', { maximumFractionDigits: 0 })}`

// Products images come back as /media/... paths; the Vite proxy forwards them.
export const mediaUrl = (path) => (path ? path : null)

export const badgeLabel = {
  new: 'New Seller',
  rising: 'Rising',
  trusted: 'Trusted',
  top: 'Top Rated',
}

export const shipLabel = {
  placed: 'Placed',
  shipped: 'Shipped',
  delivered: 'Delivered',
}

// Tailwind classes for a shipping-status pill.
export const shipTone = {
  placed: 'bg-stone text-slate',
  shipped: 'bg-peri/30 text-peri-dk',
  delivered: 'bg-teal/10 text-teal',
}

export const payLabel = {
  pending: 'Payment pending',
  paid: 'Paid',
  failed: 'Payment failed',
}
