import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import { Button, Field, Input, Alert } from '../../components/ui'
import api from '../../lib/api'
import { taka } from '../../lib/format'

const NAV = [
  { to: '/vendor', label: 'Products', end: true },
  { to: '/vendor/orders', label: 'Orders' },
  { to: '/vendor/earnings', label: 'Earnings' },
  { to: '/vendor/settings', label: 'Store settings' },
]

const empty = { name: '', description: '', price: '', stock: 0, category: '', is_active: true }

export default function VendorProducts() {
  const [profile, setProfile] = useState(null)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [editing, setEditing] = useState(null) // null | 'new' | product object
  const [form, setForm] = useState(empty)
  const [imageFile, setImageFile] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const load = () => {
    api.get('/vendor/profile/').then((r) => setProfile(r.data)).catch(() => {})
    api.get('/vendor/products/').then((r) => setProducts(r.data?.results ?? [])).catch(() => {})
    api.get('/catalog/categories/').then((r) => setCategories(r.data)).catch(() => {})
  }
  useEffect(load, [])

  const approved = profile?.verification_status === 'approved'

  const openNew = () => {
    setForm(empty)
    setImageFile(null)
    setErrors({})
    setEditing('new')
  }
  const openEdit = (p) => {
    setForm({
      name: p.name,
      description: p.description || '',
      price: p.price,
      stock: p.stock,
      category: p.category || '',
      is_active: p.is_active,
    })
    setImageFile(null)
    setErrors({})
    setEditing(p)
  }

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => {
      if (k === 'category' && !v) return
      fd.append(k, v)
    })
    if (imageFile) fd.append('image', imageFile)
    try {
      if (editing === 'new') {
        await api.post('/vendor/products/', fd)
      } else {
        await api.patch(`/vendor/products/${editing.id}/`, fd)
      }
      setEditing(null)
      load()
    } catch (err) {
      setErrors(err.response?.data || { detail: 'Something went wrong.' })
    } finally {
      setBusy(false)
    }
  }

  const remove = async (p) => {
    if (!confirm(`Delete “${p.name}”?`)) return
    await api.delete(`/vendor/products/${p.id}/`)
    load()
  }

  const fe = (k) => (Array.isArray(errors[k]) ? errors[k][0] : errors[k])

  return (
    <DashboardLayout title="Vendor dashboard" nav={NAV}>
      {!approved && (
        <Alert tone="warn">
          <strong>Application under review.</strong> An admin is verifying your store. You can
          set things up, but products stay private until you’re approved.
        </Alert>
      )}

      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Products</h1>
          <p className="text-sm text-slate">{products.length} listed</p>
        </div>
        <Button onClick={openNew}>Add product</Button>
      </div>

      {products.length === 0 ? (
        <div className="rounded-bento border border-dashed border-line bg-paper p-10 text-center text-slate">
          No products yet. Click <strong>Add product</strong> to list your first item.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-bento border border-line bg-paper">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-slate">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{p.name}</div>
                    <div className="text-xs text-slate">{p.category_name || 'Uncategorized'}</div>
                  </td>
                  <td className="px-4 py-3 text-ink">{taka(p.price)}</td>
                  <td className="px-4 py-3 text-ink">{p.stock}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${p.is_active ? 'bg-teal/10 text-teal' : 'bg-stone text-slate'}`}>
                      {p.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(p)} className="mr-3 text-teal hover:underline">Edit</button>
                    <button onClick={() => remove(p)} className="text-bad hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Editor */}
      {editing && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 p-4" onClick={() => setEditing(null)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-bento bg-paper p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-lg font-bold text-ink">
              {editing === 'new' ? 'Add product' : 'Edit product'}
            </h2>
            <form onSubmit={submit}>
              {errors.detail && <Alert>{fe('detail')}</Alert>}
              <Field label="Name" error={fe('name')}>
                <Input name="name" required value={form.name} onChange={onChange} />
              </Field>
              <Field label="Description" error={fe('description')}>
                <textarea
                  name="description" value={form.description} onChange={onChange} rows={3}
                  className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 outline-none focus:border-teal"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Price (৳)" error={fe('price')}>
                  <Input name="price" type="number" step="0.01" required value={form.price} onChange={onChange} />
                </Field>
                <Field label="Stock" error={fe('stock')}>
                  <Input name="stock" type="number" required value={form.stock} onChange={onChange} />
                </Field>
              </div>
              <Field label="Category" error={fe('category')}>
                <select
                  name="category" value={form.category} onChange={onChange}
                  className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 outline-none focus:border-teal"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Image" error={fe('image')}>
                <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} className="text-sm" />
              </Field>
              <label className="mb-4 flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" name="is_active" checked={form.is_active} onChange={onChange} />
                Active (visible to shoppers)
              </label>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="line" onClick={() => setEditing(null)}>Cancel</Button>
                <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
