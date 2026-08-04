import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { Alert, Button, Field, Input } from '../components/ui'
import { useAuth } from '../context/AuthContext'

/* Step-1 vendor account creation. Business details are collected here for the MVP;
   the account is created with role=vendor and a pending VendorProfile. */
export default function VendorSignup() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    first_name: '',
    email: '',
    phone: '',
    password: '',
    business_name: '',
  })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const fieldError = (name) => (Array.isArray(errors[name]) ? errors[name][0] : errors[name])

  async function onSubmit(e) {
    e.preventDefault()
    setErrors({})
    setBusy(true)
    try {
      await register({ ...form, role: 'vendor' })
      navigate('/vendor', { replace: true })
    } catch (err) {
      setErrors(err.response?.data || {})
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Tell us about your store" subtitle="Sell to buyers across Bangladesh.">
      <form onSubmit={onSubmit}>
        {errors.detail && <Alert>{fieldError('detail')}</Alert>}
        <Field label="Store name" error={fieldError('business_name')}>
          <Input name="business_name" required value={form.business_name} onChange={onChange} placeholder="Dhaka Home Studio" />
        </Field>
        <Field label="Your name" error={fieldError('first_name')}>
          <Input name="first_name" value={form.first_name} onChange={onChange} placeholder="Rifat" />
        </Field>
        <Field label="Email" error={fieldError('email')}>
          <Input name="email" type="email" required value={form.email} onChange={onChange} placeholder="you@example.com" />
        </Field>
        <Field label="Mobile number" error={fieldError('phone')}>
          <Input name="phone" value={form.phone} onChange={onChange} placeholder="+880 1XXX XXXXXX" />
        </Field>
        <Field label="Password" error={fieldError('password')}>
          <Input name="password" type="password" required value={form.password} onChange={onChange} placeholder="At least 8 characters" />
        </Field>
        <Button type="submit" full disabled={busy}>
          {busy ? 'Submitting…' : 'Submit for review'}
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-slate">
        Just want to shop?{' '}
        <Link to="/signup" className="font-semibold text-ink">
          Create a customer account
        </Link>
      </p>
    </AuthLayout>
  )
}
