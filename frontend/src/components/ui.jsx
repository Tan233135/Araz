/* Small design-token-aligned primitives reused across the app. */

export function Button({ variant = 'solid', full, className = '', ...props }) {
  const base =
    'inline-flex items-center justify-center rounded-full px-5 py-2.5 font-medium transition disabled:opacity-50 disabled:cursor-not-allowed'
  const variants = {
    solid: 'bg-teal text-paper hover:opacity-90',
    line: 'border border-ink text-ink hover:bg-ink hover:text-paper',
    ghost: 'bg-mist text-ink hover:bg-stone',
  }
  return (
    <button
      className={`${base} ${variants[variant]} ${full ? 'w-full' : ''} ${className}`}
      {...props}
    />
  )
}

export function Field({ label, error, children }) {
  return (
    <label className="block mb-4">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-bad">{error}</span>}
    </label>
  )
}

export function Input({ className = '', ...props }) {
  return (
    <input
      className={`w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-ink outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20 placeholder:text-slate ${className}`}
      {...props}
    />
  )
}

export function Alert({ tone = 'bad', children }) {
  const tones = {
    bad: 'bg-bad/10 text-bad',
    warn: 'bg-warn/10 text-warn',
    ok: 'bg-teal/10 text-teal',
  }
  return (
    <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>
  )
}
