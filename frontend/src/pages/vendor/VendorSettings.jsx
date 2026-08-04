import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import { Button, Field, Input, Alert } from '../../components/ui'
import api from '../../lib/api'

const NAV = [
  { to: '/vendor', label: 'Products', end: true },
  { to: '/vendor/orders', label: 'Orders' },
  { to: '/vendor/earnings', label: 'Earnings' },
  { to: '/vendor/settings', label: 'Store settings' },
]

const STATUS_TONE = { approved: 'ok', pending: 'warn', rejected: 'bad' }

export default function VendorSettings() {
  const [form, setForm] = useState(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/vendor/profile/').then((r) => setForm(r.data)).catch(() => {})
  }, [])

  if (!form) return <DashboardLayout title="Vendor dashboard" nav={NAV}>Loading…</DashboardLayout>

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setSaved(false)
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.patch('/vendor/profile/', {
        business_name: form.business_name,
        description: form.description,
        shipping_rate: form.shipping_rate,
        return_policy: form.return_policy,
      })
      setForm(data)
      setSaved(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardLayout title="Vendor dashboard" nav={NAV}>
      <div className="mb-5 flex items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Store settings</h1>
        <span className={`rounded-full px-2.5 py-0.5 text-xs ${
          { ok: 'bg-teal/10 text-teal', warn: 'bg-warn/10 text-warn', bad: 'bg-bad/10 text-bad' }[STATUS_TONE[form.verification_status]]
        }`}>
          {form.verification_status}
        </span>
      </div>

      <form onSubmit={submit} className="max-w-lg">
        {saved && <Alert tone="ok">Saved.</Alert>}
        <Field label="Store name">
          <Input name="business_name" value={form.business_name} onChange={onChange} />
        </Field>
        <Field label="Store description">
          <textarea
            name="description" rows={3} value={form.description || ''} onChange={onChange}
            className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 outline-none focus:border-teal"
          />
        </Field>
        <Field label="Default shipping rate (৳)">
          <Input name="shipping_rate" type="number" step="0.01" value={form.shipping_rate} onChange={onChange} />
        </Field>
        <Field label="Return policy (shown to buyers)">
          <textarea
            name="return_policy" rows={2} value={form.return_policy || ''} onChange={onChange}
            className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 outline-none focus:border-teal"
          />
        </Field>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
      </form>
    </DashboardLayout>
  )
}
