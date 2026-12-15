// Admin home page: platform statistics
'use client'
import Link from 'next/link'
import { useFetch, money } from '@/lib/api'
import { Async, Card, Stat } from '@/components/ui'

type Overview = {
  users: number; orders: number; revenue: number
  stores: { total: number; pending: number; approved: number; rejected: number; suspended: number }
  ordersByDay: { _id: string; orders: number; revenue: number }[]
  topStores: { _id: string; name: string; slug: string; revenue: number; orders: number }[]
  pendingApplications: { _id: string; name: string; logo: string; specialization: string; submittedAt: string; owner?: { name: string; email: string } }[]
}

// Shows the numbers, charts and top stores
export default function AdminHome() {
  const { data, error, loading } = useFetch<Overview>('/admin/overview')
  const max = Math.max(1, ...(data?.ordersByDay.map((d) => d.orders) || [0]))
  return (
    <Async loading={loading} error={error}>
      {data && (
        <div className="max-w-6xl flex flex-col gap-6">
          <header><h1 className="text-3xl font-bold text-gray-800">Platform overview</h1><p className="text-gray-500">Everything happening on FastStore</p></header>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Users" value={data.users} />
            <Stat label="Stores" value={data.stores.total} />
            <Stat label="Orders" value={data.orders} />
            <Stat label="Platform sales" value={money(data.revenue)} tone="green" />
            <Link href="/admin/stores?status=PENDING"><Stat label="Pending applications" value={data.stores.pending} tone="amber" /></Link>
            <Stat label="Approved stores" value={data.stores.approved} tone="green" />
            <Stat label="Rejected stores" value={data.stores.rejected} tone="red" />
            <Stat label="Suspended stores" value={data.stores.suspended} tone="red" />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <Card>
              <div className="flex justify-between mb-3"><h2 className="font-bold text-lg">Pending applications</h2><Link href="/admin/stores?status=PENDING" className="text-indigo-600 text-sm">View all →</Link></div>
              {data.pendingApplications.length === 0 ? <p className="text-slate-500">Nothing waiting for review 🎉</p> : (
                <ul className="divide-y">{data.pendingApplications.map((s) => (
                  <li key={s._id}><Link href={`/admin/stores/${s._id}`} className="py-2 flex items-center gap-3 hover:bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}<img src={s.logo} alt="" className="w-10 h-10 rounded-lg object-cover" />
                    <span className="flex-1 min-w-0"><b>{s.name}</b><span className="block text-xs text-slate-500">{s.owner?.name} · {s.specialization}</span></span>
                    <span className="text-indigo-600 text-sm font-semibold">Review</span>
                  </Link></li>
                ))}</ul>
              )}
            </Card>
            <Card>
              <h2 className="font-bold text-lg mb-3">Top stores by sales</h2>
              {data.topStores.length === 0 ? <p className="text-slate-500">No sales yet.</p> : (
                <ul className="divide-y">{data.topStores.map((s) => (
                  <li key={s._id} className="py-2 flex justify-between"><Link href={`/${s.slug}`} className="hover:text-indigo-600">{s.name}</Link><span><b>{money(s.revenue)}</b> <span className="text-slate-500 text-sm">· {s.orders} orders</span></span></li>
                ))}</ul>
              )}
            </Card>
          </div>

          <Card>
            <h2 className="font-bold text-lg mb-3">Orders, last 30 days</h2>
            {data.ordersByDay.length === 0 ? <p className="text-slate-500">No orders yet.</p> : (
              <div className="flex items-end gap-1.5 h-36">
                {data.ordersByDay.map((d) => (
                  <div key={d._id} className="flex-1 flex flex-col justify-end h-full" title={`${d._id}: ${d.orders} orders · ${money(d.revenue)}`}>
                    <div className="w-full bg-indigo-500 rounded-t" style={{ height: `${Math.max(4, (d.orders / max) * 100)}%` }} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </Async>
  )
}
