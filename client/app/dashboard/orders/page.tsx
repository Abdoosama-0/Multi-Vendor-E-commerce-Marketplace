// Store orders page
'use client'
import Link from 'next/link'
import { useState } from 'react'
import { useFetch, money } from '@/lib/api'
import { Async, Pagination, StatusBadge } from '@/components/ui'

type O = { _id: string; status: string; totalPrice: number; totalQuantity: number; createdAt: string; paymentMethod: string; userId?: { name: string; email: string } }
const TABS = ['all', 'pending', 'shipped', 'delivered', 'cancelled']

// Lists orders with status filtering
export default function SellerOrders() {
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const { data, error, loading } = useFetch<{ orders: O[]; currentPage: number; totalPages: number }>(`/seller/orders?status=${status}&page=${page}`)
  return (
    <div className="max-w-5xl flex flex-col gap-4">
      <h1 className="text-3xl font-bold text-gray-800">Orders</h1>
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => { setStatus(t); setPage(1) }} className={`px-4 py-1.5 rounded-full text-sm font-semibold border capitalize cursor-pointer ${status === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-300 text-slate-700'}`}>{t}</button>
        ))}
      </div>
      <Async loading={loading} error={error}>
        {data && (data.orders.length === 0 ? <p className="text-slate-600">No orders.</p> : (
          <>
            <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-600 text-sm"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total</th><th className="p-3">Date</th><th className="p-3">Status</th></tr></thead>
                <tbody className="divide-y">
                  {data.orders.map((o) => (
                    <tr key={o._id} className="hover:bg-slate-50">
                      <td className="p-3"><Link className="text-indigo-600 font-semibold" href={`/dashboard/orders/${o._id}`}>#{o._id.slice(-8)}</Link></td>
                      <td className="p-3">{o.userId?.name}<span className="block text-xs text-slate-500">{o.userId?.email}</span></td>
                      <td className="p-3">{o.totalQuantity}</td>
                      <td className="p-3 font-semibold">{money(o.totalPrice)}</td>
                      <td className="p-3 text-sm text-slate-600">{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td className="p-3"><StatusBadge status={o.status} /></td>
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
