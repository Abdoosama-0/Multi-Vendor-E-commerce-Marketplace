// Store categories: add, edit and delete
'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { api, useFetch } from '@/lib/api'
import { Async, Btn, Card, Field, inputCls } from '@/components/ui'

type Cat = { _id: string; name: string; description: string; categoryPhoto: string; productCount: number }
const MAX_SIZE = 5 * 1024 * 1024

// Shows the categories and, after "Add category" or "Edit", the form
export default function CategoriesPage() {
  const { data, error, loading, reload } = useFetch<{ categories: Cat[] }>('/seller/categories')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Cat | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [removeCurrent, setRemoveCurrent] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  // Local preview of the newly chosen photo, released when it changes
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : ''), [photo])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  // Clears and closes the form
  const reset = () => { setOpen(false); setEditing(null); setName(''); setDescription(''); setPhoto(null); setRemoveCurrent(false); setMessage('') }
  // Opens an empty form for a new category
  const add = () => { reset(); setOpen(true) }
  // Opens the form filled with a category to edit it
  const edit = (c: Cat) => { setEditing(c); setName(c.name); setDescription(c.description || ''); setPhoto(null); setRemoveCurrent(false); setMessage(''); setOpen(true) }

  // Closes the form with the Escape key
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') reset() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Checks the chosen photo with the same limits as the server (images only, 5MB)
  const choosePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = '' // lets the same file be chosen again after removing it
    if (!f) return
    if (!f.type.startsWith('image/')) { setMessage(`${f.name} is not an image`); return }
    if (f.size > MAX_SIZE) { setMessage(`${f.name} is larger than 5MB`); return }
    setMessage(''); setPhoto(f)
  }

  // Saves the category (new or edited)
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMessage('')
    const fd = new FormData()
    fd.append('name', name); fd.append('description', description)
    if (photo) fd.append('categoryPhoto', photo)
    else if (editing && removeCurrent) fd.append('removePhoto', 'true')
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
    if (editing?._id === c._id) reset()
    reload()
  }

  const current = removeCurrent ? '' : editing?.categoryPhoto || ''
  const shown = preview || current
  // The red button removes the new photo, or the current one when there is no new photo
  const removePhoto = () => { if (photo) setPhoto(null); else setRemoveCurrent(true) }
  return (
    <div className="max-w-4xl">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-gray-800">Categories</h1>
          <Btn type="button" onClick={add}>+ Add category</Btn>
        </div>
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
      {open && (
        <div onClick={reset} className="fixed inset-0 z-50 bg-slate-900/90 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="category-form-title" className="w-full max-w-md max-h-[90vh] overflow-y-auto">
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h2 id="category-form-title" className="font-bold text-lg">{editing ? `Edit "${editing.name}"` : 'New category'}</h2>
                <button type="button" aria-label="Close" onClick={reset} className="text-slate-500 hover:text-slate-800 text-xl cursor-pointer">✕</button>
              </div>
              <form onSubmit={save} className="flex flex-col gap-3">
                <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoFocus /></Field>
                <Field label="Description"><textarea className={inputCls} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} /></Field>
                <Field label="Photo (optional, one image)">
                  {shown ? (
                    <div className="relative w-fit mt-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={shown} alt={photo?.name || 'Category photo'} className="w-32 h-32 object-cover rounded-lg border" />
                      <button type="button" aria-label="Remove photo" title="Remove photo" onClick={removePhoto} className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-7 h-7 text-sm shadow cursor-pointer">✕</button>
                    </div>
                  ) : (
                    <Btn type="button" tone="ghost" onClick={() => fileInput.current?.click()}>+ Add photo</Btn>
                  )}
                  <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={choosePhoto} />
                </Field>
                {message && <p className="text-red-600 text-sm">{message}</p>}
                <div className="flex gap-2">
                  <Btn type="submit" disabled={busy}>{busy ? 'Saving...' : editing ? 'Update' : 'Add'}</Btn>
                  <Btn type="button" tone="ghost" onClick={reset}>Cancel</Btn>
                </div>
              </form>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
