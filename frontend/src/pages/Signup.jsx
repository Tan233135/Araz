import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { Alert, Button, Field, Input } from '../components/ui'
import { useAuth } from '../context/AuthContext'

export default function Signup() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function onSubmit(e) {
    e.preventDefault()
    setErrors({})
    setBusy(true)
    try {
      await register({ ...form, role: 'customer' })
      navigate('/', { replace: true })
    } catch (err) {
      const data = err.response?.data || {}
      setErrors(data)
    } finally {
      setBusy(false)
    }
  }

  const fieldError = (name) => (Array.isArray(errors[name]) ? errors[name][0] : errors[name])

  return (
    <AuthLayout title="Create your account" subtitle="Shop across every store with one login.">
      <form onSubmit={onSubmit}>
        {errors.detail && <Alert>{fieldError('detail')}</Alert>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" error={fieldError('first_name')}>
            <Input name="first_name" value={form.first_name} onChange={onChange} placeholder="Rifat" />
          </Field>
          <Field label="Last name" error={fieldError('last_name')}>
            <Input name="last_name" value={form.last_name} onChange={onChange} placeholder="Hasan" />
          </Field>
        </div>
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
          {busy ? 'Creating…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-slate">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ink">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
