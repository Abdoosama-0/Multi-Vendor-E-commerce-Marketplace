// Add and edit product form
'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { api, useFetch, type ProductT } from '@/lib/api'
import { Btn, Card, Field, inputCls } from '@/components/ui'

type Cat = { _id: string; name: string }

/** Add / edit product. Categories offered are the seller's own; the server re-checks ownership anyway. */
// Renders the form
export default function ProductForm({ product }: { product?: ProductT }) {
  const router = useRouter()
  const cats = useFetch<{ categories: Cat[] }>('/seller/categories')
  const [form, setForm] = useState({
    title: product?.title || '',
    price: product ? String(product.price) : '',
    quantity: product ? String(product.quantity) : '',
    details: product?.details || '',
    category: typeof product?.category === 'object' ? product.category._id : '',
  })
  const [existing, setExisting] = useState<string[]>(product?.imageUrls || [])
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  // Updates a form field value
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  // Saves the product (new or edited)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErrors({}); setMessage('')
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    if (product) fd.append('existingImages', JSON.stringify(existing))
    files.forEach((f) => fd.append('images', f))
    const r = product
      ? await api(`/seller/products/${product._id}`, { method: 'PATCH', form: fd })
      : await api('/seller/products', { method: 'POST', form: fd })
    setBusy(false)
    if (!r.ok) { setErrors(r.data.errors || {}); setMessage(r.data.message || r.data.error || 'Failed'); return }
    router.push('/dashboard/products')
  }

  const noCats = !cats.loading && (cats.data?.categories.length ?? 0) === 0
  return (
    <Card className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-4">{product ? 'Edit product' : 'Add product'}</h1>
      {noCats && <p className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 mb-4">Create a category first so products can be organised. <a className="underline" href="/dashboard/categories">Go to categories</a></p>}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Title" error={errors.title}><input className={inputCls} value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={150} required /></Field>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Price (EGP)" error={errors.price}><input type="number" min={0} step="0.01" className={inputCls} value={form.price} onChange={(e) => set('price', e.target.value)} required /></Field>
          <Field label="Quantity in stock" error={errors.quantity}><input type="number" min={0} step={1} className={inputCls} value={form.quantity} onChange={(e) => set('quantity', e.target.value)} required /></Field>
          <Field label="Category" error={errors.category}>
            <select className={inputCls} value={form.category} onChange={(e) => set('category', e.target.value)} required>
              <option value="">Choose...</option>
              {cats.data?.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Details" error={errors.details}><textarea rows={4} className={inputCls} value={form.details} onChange={(e) => set('details', e.target.value)} /></Field>

        <Field label="Images (up to 8)" error={errors.images}>
          <div className="flex flex-wrap gap-3 mb-2">
            {existing.map((u) => (
              <div key={u} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="w-20 h-20 object-cover rounded-lg border" />
                <button type="button" onClick={() => setExisting(existing.filter((x) => x !== u))} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 text-xs cursor-pointer">✕</button>
              </div>
            ))}
          </div>
          <input type="file" multiple accept="image/png,image/jpeg,image/avif" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
        </Field>
        {message && <p className="text-red-600 font-medium">{message}</p>}
        <div className="flex gap-3">
          <Btn type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save product'}</Btn>
          <Btn type="button" tone="ghost" onClick={() => router.push('/dashboard/products')}>Cancel</Btn>
        </div>
      </form>
    </Card>
  )
}
