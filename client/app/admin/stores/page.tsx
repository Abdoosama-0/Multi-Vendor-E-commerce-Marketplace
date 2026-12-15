// Admin page: stores and store applications
'use client'
import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useFetch, type StoreT } from '@/lib/api'
import { Async, Pagination, StatusBadge, inputCls } from '@/components/ui'

type Row = StoreT & { owner?: { name: string; email: string } }
const TABS = ['', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']

// Lists stores with search and status filtering
function Stores() {
  const sp = useSearchParams()
  const [status, setStatus] = useState(sp.get('status') || '')
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  // Waits for the user to stop typing before searching
  useEffect(() => { const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1) }, 350); return () => clearTimeout(t) }, [searchInput])
  const qs = new URLSearchParams({ page: String(page) })
  if (status) qs.set('status', status)
  if (search) qs.set('search', search)
  const { data, error, loading } = useFetch<{ stores: Row[]; currentPage: number; totalPages: number; totalStores: number }>(`/admin/stores?${qs}`)

  return (
    <div className="max-w-6xl flex flex-col gap-4">
      <h1 className="text-3xl font-bold text-gray-800">Stores</h1>
      <div className="flex flex-wrap gap-2 items-center">
        {TABS.map((t) => (
          <button key={t} onClick={() => { setStatus(t); setPage(1) }} className={`px-4 py-1.5 rounded-full text-sm font-semibold border cursor-pointer ${status === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-300 text-slate-700'}`}>{t || 'All'}</button>
        ))}
        <input className={`${inputCls} !w-64 !p-2 ml-auto`} placeholder="Search name or slug..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
      </div>
      <Async loading={loading} error={error}>
        {data && (data.stores.length === 0 ? <p className="text-slate-600">No stores.</p> : (
          <>
            <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-600 text-sm"><tr><th className="p-3">Store</th><th className="p-3">Owner</th><th className="p-3">Specialization</th><th className="p-3">Submitted</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
                <tbody className="divide-y">
                  {data.stores.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <td className="p-3"><div className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={s.logo} alt="" className="w-10 h-10 rounded-lg object-cover" /><span><b>{s.name}</b><span className="block text-xs text-slate-500">/{s.slug}</span></span></div></td>
                      <td className="p-3 text-sm">{s.owner?.name}<span className="block text-xs text-slate-500">{s.owner?.email}</span></td>
                      <td className="p-3 text-sm">{s.specialization}</td>
                      <td className="p-3 text-sm text-slate-600">{s.submittedAt && new Date(s.submittedAt).toLocaleDateString()}</td>
                      <td className="p-3"><StatusBadge status={s.status!} /></td>
                      <td className="p-3 text-right"><Link href={`/admin/stores/${s._id}`} className="text-indigo-600 font-semibold">{s.status === 'PENDING' ? 'Review' : 'Manage'}</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.currentPage} totalPages={data.totalPages} onChange={setPage} />
          </>
        ))}
      </Async>
    </div>
  )
}
// The page itself, wrapped in Suspense
export default function StoresPage() { return <Suspense><Stores /></Suspense> }
