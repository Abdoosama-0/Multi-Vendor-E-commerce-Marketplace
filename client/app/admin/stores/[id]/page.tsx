// Admin page: review a store (approve, reject, suspend, edit, delete)
'use client'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api, useFetch, type StoreT } from '@/lib/api'
import { Async, Btn, Card, Field, StatusBadge, inputCls } from '@/components/ui'

type Detail = {
  store: StoreT & { owner: { name: string; email: string; phone?: string; isBanned?: boolean }; reviewedAt?: string; reviewedBy?: { name: string }; adminNotification?: { sent: boolean; error: string } }
  stats: { products: number; orders: number }
}
const SPECS = ['Supplements', 'Electronics', 'Clothing', 'Food', 'Beauty', 'Home & Garden', 'Sports', 'Books', 'Toys', 'Other']

// Shows the store, its owner and the decision buttons
export default function ReviewStore() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data, error, loading, reload } = useFetch<Detail>(`/admin/stores/${id}`)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', slug: '', description: '', specialization: 'Other', isFeatured: false })
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Fills the edit form with the store data
  useEffect(() => {
    const s = data?.store
    if (s) setForm({ name: s.name, slug: s.slug, description: s.description, specialization: s.specialization, isFeatured: !!s.isFeatured })
  }, [data])

  // Runs a decision: approve, reject, suspend or reactivate
  const act = async (action: 'approve' | 'reject' | 'suspend' | 'reactivate') => {
    if (action === 'reject' && !confirm('Reject this application?')) return
    if (action === 'suspend' && !confirm('Suspend this store? It disappears from the marketplace and its owner is locked out.')) return
    setBusy(true); setNotice('')
    const r = await api(`/admin/stores/${id}/${action}`, { method: 'POST', body: { reason } })
    setBusy(false)
    if (!r.ok) { setNotice(r.data.message); reload(); return }
    setNotice(`${r.data.message}. ${r.data.emailSent ? 'The owner was notified by email.' : 'The email to the owner could not be sent.'}`)
    setReason(''); reload()
  }

  // Saves the store changes
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErrors({})
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)))
    const r = await api(`/admin/stores/${id}`, { method: 'PATCH', form: fd })
    if (!r.ok) { setErrors(r.data.errors || {}); setNotice(r.data.message); return }
    setEditing(false); setNotice('Store updated'); reload()
  }

  // Deletes the store
  const remove = async () => {
    if (!confirm('Permanently delete this store, its products and categories? This cannot be undone.')) return
    const r = await api(`/admin/stores/${id}`, { method: 'DELETE' })
    if (!r.ok) { setNotice(r.data.message); return }
    router.push('/admin/stores')
  }

  return (
    <Async loading={loading} error={error}>
      {data && (() => {
        const s = data.store
        return (
          <div className="max-w-4xl flex flex-col gap-4">
            <Link href="/admin/stores" className="text-indigo-600 font-semibold">← All stores</Link>
            <Card className="!p-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.coverImage} alt="" className="w-full h-44 object-cover" />
              <div className="p-5 flex flex-wrap items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.logo} alt="" className="w-20 h-20 rounded-2xl object-cover border" />
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold">{s.name}</h1>
                  <p className="text-slate-500">/{s.slug} · {s.specialization}</p>
                </div>
                <StatusBadge status={s.status!} />
              </div>
            </Card>

            {notice && <p className="bg-indigo-50 border border-indigo-200 text-indigo-900 rounded-xl p-3">{notice}</p>}

            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <h2 className="font-bold mb-2">Application</h2>
                <p className="text-slate-700 whitespace-pre-line mb-3">{s.description}</p>
                <dl className="text-sm grid grid-cols-[110px_1fr] gap-y-1">
                  <dt className="text-slate-500">Submitted</dt><dd>{s.submittedAt && new Date(s.submittedAt).toLocaleString()}</dd>
                  <dt className="text-slate-500">Contact email</dt><dd>{s.contact?.email || '-'}</dd>
                  <dt className="text-slate-500">Phone</dt><dd>{s.contact?.phone || '-'}</dd>
                  <dt className="text-slate-500">Address</dt><dd>{s.contact?.address || '-'}</dd>
                  <dt className="text-slate-500">Website</dt><dd>{s.contact?.website || '-'}</dd>
                  <dt className="text-slate-500">Products / orders</dt><dd>{data.stats.products} / {data.stats.orders}</dd>
                </dl>
              </Card>
              <Card>
                <h2 className="font-bold mb-2">Owner</h2>
                <p>{s.owner?.name}</p><p className="text-sm text-slate-600">{s.owner?.email}</p><p className="text-sm text-slate-600">{s.owner?.phone}</p>
                {s.owner?.isBanned && <p className="text-red-600 text-sm font-semibold mt-1">Account is banned</p>}
                {s.reviewedAt && <p className="text-xs text-slate-500 mt-3">Reviewed {new Date(s.reviewedAt).toLocaleString()}{s.reviewedBy ? ` by ${s.reviewedBy.name}` : ''}</p>}
                {s.rejectionReason && <p className="text-sm mt-2 bg-red-50 border border-red-200 rounded-lg p-2"><b>Rejection reason:</b> {s.rejectionReason}</p>}
                {s.suspensionReason && <p className="text-sm mt-2 bg-amber-50 border border-amber-200 rounded-lg p-2"><b>Suspension reason:</b> {s.suspensionReason}</p>}
                {s.adminNotification && !s.adminNotification.sent && <p className="text-xs text-amber-700 mt-2">⚠ The new-application email to administrators failed to send.</p>}
              </Card>
            </div>

            <Card>
              <h2 className="font-bold mb-3">Decision</h2>
              {(s.status === 'PENDING' || s.status === 'APPROVED') && (
                <Field label={s.status === 'PENDING' ? 'Rejection reason (optional, emailed to the owner)' : 'Suspension reason (optional, emailed to the owner)'}>
                  <textarea className={inputCls} rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
                </Field>
              )}
              <div className="flex flex-wrap gap-2 mt-3">
                {(s.status === 'PENDING' || s.status === 'REJECTED') && <Btn tone="success" disabled={busy} onClick={() => act('approve')}>Approve</Btn>}
                {s.status === 'PENDING' && <Btn tone="danger" disabled={busy} onClick={() => act('reject')}>Reject</Btn>}
                {s.status === 'APPROVED' && <Btn tone="warn" disabled={busy} onClick={() => act('suspend')}>Suspend</Btn>}
                {s.status === 'SUSPENDED' && <Btn tone="success" disabled={busy} onClick={() => act('reactivate')}>Reactivate</Btn>}
                {s.status === 'APPROVED' && <Link href={`/${s.slug}`} className="px-4 py-2 rounded-xl bg-slate-100 font-semibold">View storefront</Link>}
                <Btn tone="ghost" onClick={() => setEditing(!editing)}>{editing ? 'Close editor' : 'Edit details'}</Btn>
                <Btn tone="danger" className="ml-auto" onClick={remove}>Delete store</Btn>
              </div>
            </Card>

            {editing && (
              <Card>
                <h2 className="font-bold mb-3">Edit store</h2>
                <form onSubmit={save} className="flex flex-col gap-3">
                  <Field label="Name" error={errors.name}><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                  <Field label="Slug" error={errors.slug} hint="Changing the slug changes the public URL"><input className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} /></Field>
                  <Field label="Description" error={errors.description}><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
                  <Field label="Specialization"><select className={inputCls} value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })}>{SPECS.map((x) => <option key={x}>{x}</option>)}</select></Field>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured on the homepage</label>
                  <Btn type="submit" className="w-fit">Save</Btn>
                </form>
              </Card>
            )}
          </div>
        )
      })()}
    </Async>
  )
}
