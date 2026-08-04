import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { Alert, Button, Field, Input } from '../components/ui'
import { useAuth } from '../context/AuthContext'

const HOME_FOR = { admin: '/admin', vendor: '/vendor', customer: '/' }

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = await login(form.email, form.password)
      const dest = location.state?.from?.pathname || HOME_FOR[user.role] || '/'
      navigate(dest, { replace: true })
    } catch (err) {
      const data = err.response?.data
      setError(
        data?.detail ||
          data?.reason ||
          'Incorrect email or password.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to shop or manage your store.">
      <form onSubmit={onSubmit}>
        {error && <Alert>{error}</Alert>}
        <Field label="Email">
          <Input
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={onChange}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Password">
          <Input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={onChange}
            placeholder="••••••••"
          />
        </Field>
        <Button type="submit" full disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-slate">
        New here?{' '}
        <Link to="/signup" className="font-semibold text-ink">
          Create an account
        </Link>{' '}
        ·{' '}
        <Link to="/sell" className="font-semibold text-ink">
          Sell with us
        </Link>
      </p>
    </AuthLayout>
  )
}
