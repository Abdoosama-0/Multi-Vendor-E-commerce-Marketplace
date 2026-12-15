// Store dashboard home: sales and statistics
'use client'
import Link from 'next/link'
import { useFetch, money } from '@/lib/api'
import { Async, Card, Stat, StatusBadge } from '@/components/ui'

type Overview = {
  store: { name: string; slug: string }
  totalSales: number; itemsSold: number; totalOrders: number; pendingOrders: number
  totalProducts: number; outOfStock: number; lowStockThreshold: number
  lowStock: { _id: string; title: string; quantity: number }[]
  salesByDay: { _id: string; revenue: number; orders: number }[]
  recentOrders: { _id: string; status: string; totalPrice: number; createdAt: string; userId?: { name: string } }[]
}

// Shows the numbers, low-stock products and recent orders
export default function DashboardHome() {
  const { data, error, loading } = useFetch<Overview>('/seller/overview')
  const max = Math.max(1, ...(data?.salesByDay.map((d) => d.revenue) || [0]))
  return (
    <Async loading={loading} error={error}>
      {data && (
        <div className="flex flex-col gap-6 max-w-6xl">
          <header className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">{data.store.name}</h1>
              <p className="text-gray-500">Your store at a glance</p>
            </div>
            <Link href={`/${data.store.slug}`} className="bg-slate-900 text-white font-semibold px-4 py-2 rounded-xl hover:bg-indigo-600 transition">View storefront ↗</Link>
          </header>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Total sales" value={money(data.totalSales)} tone="green" />
            <Stat label="Total orders" value={data.totalOrders} />
            <Stat label="Pending orders" value={data.pendingOrders} tone="amber" />
            <Stat label="Products" value={data.totalProducts} />
            <Stat label="Items sold" value={data.itemsSold} />
            <Stat label={`Low stock (≤${data.lowStockThreshold})`} value={data.lowStock.length} tone={data.lowStock.length ? 'amber' : 'green'} />
            <Stat label="Out of stock" value={data.outOfStock} tone={data.outOfStock ? 'red' : 'green'} />
          </div>

          <Card>
            <h2 className="font-bold text-lg mb-3">Sales, last 14 days</h2>
            {data.salesByDay.length === 0 ? <p className="text-slate-500">No sales yet.</p> : (
              <div className="flex items-end gap-2 h-40">
                {data.salesByDay.map((d) => (
                  <div key={d._id} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d._id}: ${money(d.revenue)} (${d.orders} orders)`}>
                    <div className="w-full bg-indigo-500 rounded-t" style={{ height: `${Math.max(4, (d.revenue / max) * 100)}%` }} />
                    <span className="text-[10px] text-slate-500 mt-1">{d._id.slice(5)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="grid lg:grid-cols-2 gap-4">
            <Card>
              <div className="flex justify-between mb-3"><h2 className="font-bold text-lg">Low-stock products</h2><Link href="/dashboard/inventory?stock=low" className="text-indigo-600 text-sm">Manage →</Link></div>
              {data.lowStock.length === 0 ? <p className="text-slate-500">Everything is well stocked.</p> : (
                <ul className="divide-y">{data.lowStock.map((p) => (
                  <li key={p._id} className="py-2 flex justify-between"><span>{p.title}</span><span className="font-semibold text-amber-600">{p.quantity} left</span></li>
                ))}</ul>
              )}
            </Card>
            <Card>
              <div className="flex justify-between mb-3"><h2 className="font-bold text-lg">Recent orders</h2><Link href="/dashboard/orders" className="text-indigo-600 text-sm">All orders →</Link></div>
              {data.recentOrders.length === 0 ? <p className="text-slate-500">No orders yet.</p> : (
                <ul className="divide-y">{data.recentOrders.map((o) => (
                  <li key={o._id} className="py-2 flex justify-between items-center gap-2">
                    <Link href={`/dashboard/orders/${o._id}`} className="hover:text-indigo-600">#{o._id.slice(-6)} · {o.userId?.name}</Link>
                    <span className="flex items-center gap-2"><b>{money(o.totalPrice)}</b><StatusBadge status={o.status} /></span>
                  </li>
                ))}</ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </Async>
  )
}
