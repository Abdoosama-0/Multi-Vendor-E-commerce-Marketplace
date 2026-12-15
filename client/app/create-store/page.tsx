// Apply to open a store and follow the application status
'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, useFetch, type StoreT } from '@/lib/api'
import { Btn, Card, Field, ImagePicker, StatusBadge, inputCls, Async } from '@/components/ui'

const SPECS = ['Supplements', 'Electronics', 'Clothing', 'Food', 'Beauty', 'Home & Garden', 'Sports', 'Books', 'Toys', 'Other']
// Turns the store name into a URL-friendly slug
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)

// Shows the form or the application status
export default function CreateStorePage() {
  const mine = useFetch<{ store: StoreT | null }>('/stores/mine')
  const [reapply, setReapply] = useState(false)
  const [done, setDone] = useState(false)

  const [form, setForm] = useState({ name: '', slug: '', description: '', specialization: 'Other', contactEmail: '', contactPhone: '', contactAddress: '', website: '' })
  const [slugTouched, setSlugTouched] = useState(false)
  const [logo, setLogo] = useState<File | null>(null)
  const [cover, setCover] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // pre-fill when re-applying after a rejection
  // On re-application: fills the form with the previous data
  useEffect(() => {
    const s = mine.data?.store
    if (reapply && s) {
      setForm({
        name: s.name, slug: s.slug, description: s.description, specialization: s.specialization,
        contactEmail: s.contact?.email || '', contactPhone: s.contact?.phone || '', contactAddress: s.contact?.address || '', website: s.contact?.website || '',
      })
      setSlugTouched(true)
    }
  }, [reapply, mine.data])

  // Updates a form field value
  const set = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v, ...(k === 'name' && !slugTouched ? { slug: slugify(v) } : {}) }))
  }

  // Sends the store application
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErrors({}); setMessage('')
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    if (logo) fd.append('logo', logo)
    if (cover) fd.append('coverImage', cover)
    const r = await api('/stores/apply', { method: 'POST', form: fd })
    setBusy(false)
    if (!r.ok) { setErrors(r.data.errors || {}); setMessage(r.data.message || 'Failed'); return }
    setDone(true)
    mine.reload()
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 p-4 flex justify-center">
      <div className="w-full max-w-3xl py-6">
        <Async loading={mine.loading && mine.error?.status !== 401} error={mine.error && mine.error.status !== 401 ? mine.error : null}>
          {mine.error?.status === 401 ? (
            <Card className="text-center">
              <h1 className="text-2xl font-bold mb-2">Open your store on FastStore</h1>
              <p className="text-slate-600 mb-4">You need an account to apply as a seller.</p>
              <Link href="/auth/login" className="inline-block bg-indigo-600 text-white font-semibold px-6 py-2 rounded-xl">Log in</Link>
              <span className="mx-2 text-slate-400">or</span>
              <Link href="/auth/register" className="inline-block bg-slate-900 text-white font-semibold px-6 py-2 rounded-xl">Register</Link>
            </Card>
          ) : mine.data?.store && !reapply ? (
            <Card>
              <div className="flex items-center gap-4 mb-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mine.data.store.logo} alt="" className="w-16 h-16 rounded-xl object-cover" />
                <div>
                  <h1 className="text-2xl font-bold">{mine.data.store.name}</h1>
                  <StatusBadge status={mine.data.store.status!} />
                </div>
              </div>
              {done && <p className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-3 mb-3">Your application was submitted. We will email you as soon as it is reviewed.</p>}
              {mine.data.store.status === 'PENDING' && <p className="text-slate-700">Your application is waiting for review by a platform administrator. You will get an email when it is approved or rejected, and seller tools unlock after approval.</p>}
              {mine.data.store.status === 'APPROVED' && (
                <div className="flex gap-3 mt-2">
                  <Link href="/dashboard" className="bg-indigo-600 text-white font-semibold px-5 py-2 rounded-xl">Seller dashboard</Link>
                  <Link href={`/${mine.data.store.slug}`} className="bg-slate-100 font-semibold px-5 py-2 rounded-xl">View storefront</Link>
                </div>
              )}
              {mine.data.store.status === 'REJECTED' && (
                <>
                  <p className="text-slate-700 mb-2">Your application was not approved.</p>
                  {mine.data.store.rejectionReason && <p className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 mb-3"><b>Reason:</b> {mine.data.store.rejectionReason}</p>}
                  <Btn onClick={() => setReapply(true)}>Edit and re-apply</Btn>
                </>
              )}
              {mine.data.store.status === 'SUSPENDED' && (
                <p className="text-slate-700">Your store is suspended by the platform administrators. {mine.data.store.suspensionReason && <>Reason: <b>{mine.data.store.suspensionReason}</b></>}</p>
              )}
            </Card>
          ) : (
            <Card>
              <h1 className="text-3xl font-bold text-slate-800 mb-1">Create your store</h1>
              <p className="text-slate-600 mb-5">Fill in your store details. A platform administrator reviews every application before the store goes public.</p>
              <form onSubmit={submit} className="flex flex-col gap-4">
                <Field label="Store name" error={errors.name}>
                  <input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={60} required />
                </Field>
                <Field label="Store URL" error={errors.slug} hint={`Your store will live at /${form.slug || 'your-store'}`}>
                  <input className={inputCls} value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase()) }} maxLength={40} required />
                </Field>
                <div className="grid md:grid-cols-2 gap-4">
                  <ImagePicker label="Store logo" onFile={setLogo} error={errors.logo} round />
                  <ImagePicker label="Cover image" onFile={setCover} error={errors.coverImage} current={reapply ? mine.data?.store?.coverImage : undefined} />
                </div>
                <Field label="Description" error={errors.description}>
                  <textarea className={inputCls} rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={1000} required />
                </Field>
                <Field label="Specialization" error={errors.specialization}>
                  <select className={inputCls} value={form.specialization} onChange={(e) => set('specialization', e.target.value)}>
                    {SPECS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <div className="grid md:grid-cols-2 gap-4">
                  <Field label="Contact email" error={errors.contactEmail}><input type="email" className={inputCls} value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} required /></Field>
                  <Field label="Contact phone (optional)" error={errors.contactPhone}><input className={inputCls} value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} /></Field>
                  <Field label="Address (optional)" error={errors.contactAddress}><input className={inputCls} value={form.contactAddress} onChange={(e) => set('contactAddress', e.target.value)} /></Field>
                  <Field label="Website (optional)" error={errors.website}><input className={inputCls} placeholder="https://" value={form.website} onChange={(e) => set('website', e.target.value)} /></Field>
                </div>
                {message && <p className="text-red-600 font-medium">{message}</p>}
                <Btn disabled={busy} type="submit" className="py-3 text-lg">{busy ? 'Submitting...' : 'Submit application'}</Btn>
              </form>
            </Card>
          )}
        </Async>
      </div>
    </main>
  )
}
