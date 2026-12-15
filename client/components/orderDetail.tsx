// Order details view (shared by store owner and admin)
'use client'
import Link from 'next/link'
import { api, money } from '@/lib/api'
import { Btn, Card, StatusBadge } from '@/components/ui'

const NEXT: Record<string, string[]> = { pending: ['shipped', 'cancelled'], shipped: ['delivered', 'cancelled'], delivered: [], cancelled: [] }

/** Shared by the seller (can change status) and the platform admin (read only). */
// Shows the customer, address and products
export default function OrderDetail({ order, back, editable, reload }: { order: any; back: string; editable?: boolean; reload?: () => void }) {
  // Changes the order status
  const change = async (status: string) => {
    if (status === 'cancelled' && !confirm('Cancel this order? Stock will be returned to your inventory.')) return
    const r = await api(`/seller/orders/${order._id}/status`, { method: 'PATCH', body: { status } })
    if (!r.ok) alert(r.data.message)
    reload?.()
  }
  const a = order.address || {}
  return (
    <div className="max-w-4xl flex flex-col gap-4">
      <Link href={back} className="text-indigo-600 font-semibold">← Back to orders</Link>
      <Card>
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold">Order #{order._id.slice(-8)}</h1>
            <p className="text-slate-500 text-sm">{new Date(order.createdAt).toLocaleString()}{order.store?.name ? ` · ${order.store.name}` : ''}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        {editable && NEXT[order.status]?.length > 0 && (
          <div className="flex gap-2 mt-4">
            {NEXT[order.status].map((s) => <Btn key={s} tone={s === 'cancelled' ? 'danger' : 'primary'} onClick={() => change(s)}>Mark as {s}</Btn>)}
          </div>
        )}
      </Card>
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <h2 className="font-bold mb-2">Customer</h2>
          <p>{order.userId?.name}</p><p className="text-slate-600 text-sm">{order.userId?.email}</p><p className="text-slate-600 text-sm">{order.userId?.phone}</p>
        </Card>
        <Card>
          <h2 className="font-bold mb-2">Ship to</h2>
          <p className="text-slate-700">{[a.government, a.city, a.area, a.street].filter(Boolean).join(', ')}</p>
          <p className="text-slate-600 text-sm">Building {a.buildingNumber || '-'} · Apt {a.departmentNumber || '-'}</p>
          <p className="text-sm mt-2">Payment: <b>{order.paymentMethod}</b></p>
        </Card>
      </div>
      <Card>
        <h2 className="font-bold mb-3">Items</h2>
        <ul className="divide-y">
          {order.products.map((p: any, i: number) => (
            <li key={i} className="py-2 flex items-center gap-3 justify-between">
              <span className="flex items-center gap-3">{p.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image} alt="" className="w-12 h-12 rounded-lg object-cover" />}{p.title}</span>
              <span className="text-slate-600">{p.quantity} × {money(p.price)}</span>
            </li>
          ))}
        </ul>
        <p className="text-right text-xl font-bold mt-3">Total: {money(order.totalPrice)}</p>
      </Card>
    </div>
  )
}
