// Admin page: users
'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, useFetch } from '@/lib/api'
import { Async, Btn, Pagination, StatusBadge, inputCls } from '@/components/ui'

type U = { _id: string; name: string; email: string; phone?: string; role: string; isBanned: boolean; store: { _id: string; name: string; status: string } | null }

// Lists users with search
export default function UsersPage() {
  const [page, setPage] = useState(1)
  const [role, setRole] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  // Waits for the user to stop typing before searching
  useEffect(() => { const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1) }, 350); return () => clearTimeout(t) }, [searchInput])
  const qs = new URLSearchParams({ page: String(page) })
  if (role) qs.set('role', role)
  if (search) qs.set('search', search)
  const { data, error, loading, reload } = useFetch<{ users: U[]; usersCount: number; currentPage: number; totalPages: number }>(`/admin/getUsers?${qs}`)

  // Bans or unbans a user
  const ban = async (u: U) => {
    if (!confirm(`${u.isBanned ? 'Unban' : 'Ban'} ${u.name}?`)) return
    const r = await api(`/admin/banUser?id=${u._id}`, { method: 'PATCH' })
    if (!r.ok) alert(r.data.message)
    reload()
  }
  return (
    <div className="max-w-6xl flex flex-col gap-4">
      <h1 className="text-3xl font-bold text-gray-800">Users {data && <span className="text-slate-400 text-xl">({data.usersCount})</span>}</h1>
      <div className="flex flex-wrap gap-2">
        <input className={`${inputCls} !w-64 !p-2`} placeholder="Search name, email, username..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        <select className={`${inputCls} !w-48 !p-2`} value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }}>
          <option value="">All roles</option><option value="CUSTOMER">Customers</option><option value="STORE_OWNER">Store owners</option><option value="SUPER_ADMIN">Admins</option>
        </select>
      </div>
      <Async loading={loading} error={error}>
        {data && (
          <>
            <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-600 text-sm"><tr><th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Store</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
                <tbody className="divide-y">
                  {data.users.map((u) => (
                    <tr key={u._id}>
                      <td className="p-3"><b>{u.name}</b><span className="block text-xs text-slate-500">{u.email}{u.phone ? ` · ${u.phone}` : ''}</span></td>
                      <td className="p-3 text-sm">{u.role.replace('_', ' ')}</td>
                      <td className="p-3 text-sm">{u.store ? <Link className="text-indigo-600" href={`/admin/stores/${u.store._id}`}>{u.store.name} <StatusBadge status={u.store.status} /></Link> : '-'}</td>
                      <td className="p-3 text-sm">{u.isBanned ? <span className="text-red-600 font-semibold">Banned</span> : 'Active'}</td>
                      <td className="p-3 text-right">{u.role !== 'SUPER_ADMIN' && <Btn tone={u.isBanned ? 'success' : 'danger'} onClick={() => ban(u)}>{u.isBanned ? 'Unban' : 'Ban'}</Btn>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.currentPage} totalPages={data.totalPages} onChange={setPage} />
          </>
        )}
      </Async>
    </div>
  )
}
