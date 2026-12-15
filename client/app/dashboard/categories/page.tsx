// Store categories: add, edit and delete
'use client'
import { useState } from 'react'
import { api, useFetch } from '@/lib/api'
import { Async, Btn, Card, Field, inputCls } from '@/components/ui'

type Cat = { _id: string; name: string; description: string; categoryPhoto: string; productCount: number }

// Shows the categories and the form
export default function CategoriesPage() {
  const { data, error, loading, reload } = useFetch<{ categories: Cat[] }>('/seller/categories')
  const [editing, setEditing] = useState<Cat | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // Clears the form
  const reset = () => { setEditing(null); setName(''); setDescription(''); setPhoto(null); setMessage('') }
  // Fills the form with a category to edit it
  const edit = (c: Cat) => { setEditing(c); setName(c.name); setDescription(c.description || ''); setPhoto(null); setMessage('') }

  // Saves the category (new or edited)
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMessage('')
    const fd = new FormData()
    fd.append('name', name); fd.append('description', description)
    if (photo) fd.append('categoryPhoto', photo)
    const r = editing ? await api(`/seller/categories/${editing._id}`, { method: 'PUT', form: fd }) : await api('/seller/categories', { method: 'POST', form: fd })
    setBusy(false)
    if (!r.ok) { setMessage(r.data.message); return }
    reset(); reload()
  }
  // Deletes a category
  const remove = async (c: Cat) => {
    if (!confirm(`Delete category "${c.name}"?`)) return
    const r = await api(`/seller/categories/${c._id}`, { method: 'DELETE' })
    if (!r.ok) alert(r.data.message)
    reload()
  }

  return (
    <div className="max-w-5xl grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 flex flex-col gap-4">
        <h1 className="text-3xl font-bold text-gray-800">Categories</h1>
        <Async loading={loading} error={error}>
          {data && (data.categories.length === 0 ? <p className="text-slate-600">No categories yet - add your first one.</p> : (
            <ul className="bg-white rounded-2xl border shadow-sm divide-y">
              {data.categories.map((c) => (
                <li key={c._id} className="p-3 flex items-center gap-3 justify-between">
                  <span className="flex items-center gap-3 min-w-0">
                    {c.categoryPhoto && /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.categoryPhoto} alt="" className="w-12 h-12 rounded-lg object-cover" />}
                    <span className="min-w-0"><b>{c.name}</b> <span className="text-slate-500 text-sm">· {c.productCount} products</span><span className="block text-sm text-slate-500 truncate">{c.description}</span></span>
                  </span>
                  <span className="whitespace-nowrap"><button onClick={() => edit(c)} className="text-indigo-600 font-semibold mr-4 cursor-pointer">Edit</button><button onClick={() => remove(c)} className="text-red-500 font-semibold cursor-pointer">Delete</button></span>
                </li>
              ))}
            </ul>
          ))}
        </Async>
      </div>
      <Card className="h-fit">
        <h2 className="font-bold text-lg mb-3">{editing ? `Edit "${editing.name}"` : 'New category'}</h2>
        <form onSubmit={save} className="flex flex-col gap-3">
          <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /></Field>
          <Field label="Description"><textarea className={inputCls} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} /></Field>
          <Field label="Photo (optional)"><input type="file" accept="image/png,image/jpeg,image/avif" onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></Field>
          {message && <p className="text-red-600 text-sm">{message}</p>}
          <div className="flex gap-2"><Btn type="submit" disabled={busy}>{editing ? 'Update' : 'Add'}</Btn>{editing && <Btn type="button" tone="ghost" onClick={reset}>Cancel</Btn>}</div>
        </form>
      </Card>
    </div>
  )
}
