// Admin page: platform settings
'use client'
import { useEffect, useState } from 'react'
import { api, useFetch } from '@/lib/api'
import { Async, Btn, Card, Field, inputCls } from '@/components/ui'

type S = { siteName: string; supportEmail: string; adminNotificationEmail: string; allowStoreApplications: boolean }

// Renders the settings form
export default function PlatformSettings() {
  const { data, error, loading } = useFetch<{ settings: S }>('/admin/settings')
  const [form, setForm] = useState<S>({ siteName: '', supportEmail: '', adminNotificationEmail: '', allowStoreApplications: true })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [ok, setOk] = useState(false)
  // Fills the form with the current settings
  useEffect(() => { if (data) setForm(data.settings) }, [data])

  // Saves the settings
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErrors({}); setOk(false)
    const r = await api('/admin/settings', { method: 'PUT', body: form })
    if (!r.ok) { setErrors(r.data.errors || {}); return }
    setOk(true)
  }
  return (
    <Async loading={loading} error={error}>
      <Card className="max-w-xl">
        <h1 className="text-2xl font-bold mb-4">Platform settings</h1>
        <form onSubmit={save} className="flex flex-col gap-4">
          <Field label="Site name" error={errors.siteName}><input className={inputCls} value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} /></Field>
          <Field label="Support email" error={errors.supportEmail}><input className={inputCls} value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} /></Field>
          <Field label="New-application notification email" error={errors.adminNotificationEmail} hint="Used when SUPER_ADMIN_EMAIL is not set on the server. Empty = every administrator account.">
            <input className={inputCls} value={form.adminNotificationEmail} onChange={(e) => setForm({ ...form, adminNotificationEmail: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 font-medium"><input type="checkbox" checked={form.allowStoreApplications} onChange={(e) => setForm({ ...form, allowStoreApplications: e.target.checked })} /> Accept new store applications</label>
          {ok && <p className="text-green-700 font-medium">Saved ✓</p>}
          <Btn type="submit" className="w-fit">Save</Btn>
        </form>
      </Card>
    </Async>
  )
}
