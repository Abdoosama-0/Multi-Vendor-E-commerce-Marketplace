// Store settings page
'use client'
import { useEffect, useState } from 'react'
import { api, useFetch, type StoreT } from '@/lib/api'
import { Async, Btn, Card, Field, ImagePicker, inputCls } from '@/components/ui'

const SPECS = ['Supplements', 'Electronics', 'Clothing', 'Food', 'Beauty', 'Home & Garden', 'Sports', 'Books', 'Toys', 'Other']

// Renders the store data form
export default function StoreSettings() {
  const { data, error, loading, reload } = useFetch<{ store: StoreT }>('/seller/store')
  const [form, setForm] = useState({ name: '', description: '', specialization: 'Other', contactEmail: '', contactPhone: '', contactAddress: '', website: '' })
  const [logo, setLogo] = useState<File | null>(null)
  const [cover, setCover] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)

  // Fills the form with the current store data
  useEffect(() => {
    const s = data?.store
    if (s) setForm({ name: s.name, description: s.description, specialization: s.specialization, contactEmail: s.contact?.email || '', contactPhone: s.contact?.phone || '', contactAddress: s.contact?.address || '', website: s.contact?.website || '' })
  }, [data])
  // Updates a form field value
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  // Saves the store settings
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({}); setMessage(''); setOk(false)
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    if (logo) fd.append('logo', logo)
    if (cover) fd.append('coverImage', cover)
    const r = await api('/seller/store', { method: 'PUT', form: fd })
    if (!r.ok) { setErrors(r.data.errors || {}); setMessage(r.data.message); return }
    setOk(true); reload()
  }

  return (
    <Async loading={loading} error={error}>
      {data && (
        <Card className="max-w-3xl">
          <h1 className="text-2xl font-bold mb-1">Store settings</h1>
          <p className="text-slate-500 text-sm mb-4">Your storefront URL is <b>/{data.store.slug}</b> and cannot be changed here.</p>
          <form onSubmit={save} className="flex flex-col gap-4">
            <Field label="Store name" error={errors.name}><input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} required /></Field>
            <div className="grid md:grid-cols-2 gap-4">
              <ImagePicker label="Logo" current={data.store.logo} onFile={setLogo} round />
              <ImagePicker label="Cover image" current={data.store.coverImage} onFile={setCover} />
            </div>
            <Field label="Description" error={errors.description}><textarea rows={4} className={inputCls} value={form.description} onChange={(e) => set('description', e.target.value)} required /></Field>
            <Field label="Specialization" error={errors.specialization}><select className={inputCls} value={form.specialization} onChange={(e) => set('specialization', e.target.value)}>{SPECS.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Contact email" error={errors.contactEmail}><input type="email" className={inputCls} value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} required /></Field>
              <Field label="Phone" error={errors.contactPhone}><input className={inputCls} value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} /></Field>
              <Field label="Address" error={errors.contactAddress}><input className={inputCls} value={form.contactAddress} onChange={(e) => set('contactAddress', e.target.value)} /></Field>
              <Field label="Website" error={errors.website}><input className={inputCls} value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://" /></Field>
            </div>
            {message && <p className="text-red-600 font-medium">{message}</p>}
            {ok && <p className="text-green-700 font-medium">Saved ✓</p>}
            <Btn type="submit" className="w-fit">Save changes</Btn>
          </form>
        </Card>
      )}
    </Async>
  )
}
