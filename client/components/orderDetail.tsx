// Order details view (shared by store owner and admin)
'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, money } from '@/lib/api'
import { Btn, Card, StatusBadge, inputCls } from '@/components/ui'

const NEXT: Record<string, string[]> = { pending: ['shipped', 'cancelled'], shipped: ['delivered', 'cancelled'], delivered: [], cancelled: [] }

/** Shared by the seller (can change status) and the platform admin (read only). */
// Shows the customer, address and products
export default function OrderDetail({ order, back, editable, reload }: { order: any; back: string; editable?: boolean; reload?: () => void }) {
  // the "Ship" dialog that asks for the shipping company's email
  const [shipOpen, setShipOpen] = useState(false)
  const [courierEmail, setCourierEmail] = useState('')
  const [shipError, setShipError] = useState('')
  const [busy, setBusy] = useState(false)

  // Escape closes the dialog
  useEffect(() => {
    if (!shipOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) setShipOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shipOpen, busy])

  // Changes the order status
  const change = async (status: string) => {
    if (status === 'shipped') { setShipError(''); setShipOpen(true); return }
    if (status === 'cancelled' && !confirm('Cancel this order? Stock will be returned to your inventory.')) return
    if (status === 'delivered' && !confirm('Mark this order as delivered? Do this only if the shipping company told you it was delivered.')) return
    setBusy(true)
    const r = await api(`/seller/orders/${order._id}/status`, { method: 'PATCH', body: { status } })
    setBusy(false)
    if (!r.ok) alert(r.data.message)
    reload?.()
  }

  // Ships the order: the shipping company gets the details and a link to confirm the delivery
  const ship = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setShipError('')
    const r = await api(`/seller/orders/${order._id}/status`, { method: 'PATCH', body: { status: 'shipped', courierEmail } })
    setBusy(false)
    if (!r.ok) { setShipError(r.data.errors?.courierEmail || r.data.message || 'Failed'); return }
    setShipOpen(false)
    if (r.data.courierEmailSent === false) alert(r.data.message)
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
            {NEXT[order.status].map((s) => (
              <Btn key={s} disabled={busy} tone={s === 'cancelled' ? 'danger' : 'primary'} onClick={() => change(s)}>
                {s === 'shipped' ? 'Ship to shipping company' : `Mark as ${s}`}
              </Btn>
            ))}
          </div>
        )}
        {order.status === 'shipped' && order.courierEmail && (
          <p className="mt-4 text-sm bg-indigo-50 border border-indigo-100 text-indigo-900 rounded-xl p-3">
            Handed to the shipping company <b>{order.courierEmail}</b>{order.shippedAt ? ` on ${new Date(order.shippedAt).toLocaleString()}` : ''}. The order becomes delivered when they confirm it from their email.
          </p>
        )}
        {order.status === 'delivered' && order.deliveredAt && (
          <p className="mt-4 text-sm bg-green-50 border border-green-100 text-green-900 rounded-xl p-3">
            Delivered on {new Date(order.deliveredAt).toLocaleString()}{order.deliveredBy === 'courier' ? ', confirmed by the shipping company' : order.deliveredBy === 'store' ? ', marked by the store' : ''}.
          </p>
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

      {shipOpen && (
        <div onClick={() => !busy && setShipOpen(false)} className="fixed inset-0 z-50 bg-slate-900/90 flex items-center justify-center p-4">
          <form onSubmit={ship} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="ship-title" className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6">
            <h2 id="ship-title" className="text-xl font-bold text-slate-800 mb-2">Ship order #{order._id.slice(-8)}</h2>
            <p className="text-sm text-slate-600 mb-4">
              Enter the shipping company&apos;s email. They will receive the customer&apos;s address and phone, the items and the amount to collect,
              with a button to confirm the delivery. The customer will be told the order is on its way.
            </p>
            <label htmlFor="courier-email" className="block text-sm font-semibold text-slate-700 mb-1">Shipping company email</label>
            <input id="courier-email" type="email" required autoFocus className={inputCls} value={courierEmail} onChange={(e) => setCourierEmail(e.target.value)} placeholder="delivery@company.com" />
            {shipError && <p className="text-sm text-red-600 mt-2">{shipError}</p>}
            <div className="flex gap-3 justify-end mt-5">
              <Btn type="button" tone="ghost" disabled={busy} onClick={() => setShipOpen(false)}>Cancel</Btn>
              <Btn type="submit" disabled={busy}>{busy ? 'Sending...' : 'Ship and send email'}</Btn>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
