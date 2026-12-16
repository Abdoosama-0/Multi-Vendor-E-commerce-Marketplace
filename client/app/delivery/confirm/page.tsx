// Delivery confirmation for the shipping company (opened from the link in their email, no login)
'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { api, money } from '@/lib/api'

type DeliveryOrder = {
  number: string
  storeName?: string
  status: 'pending' | 'shipped' | 'delivered' | 'cancelled'
  customerName?: string
  customerPhone?: string
  address?: { government?: string; city?: string; area?: string; street?: string; buildingNumber?: string; departmentNumber?: string }
  products?: { title: string; quantity: number; price: number }[]
  totalPrice?: number
  paymentMethod?: string
  deliveredAt?: string
}

const shell = 'min-h-screen bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 p-4 flex justify-center items-start'
const card = 'bg-white shadow-2xl rounded-2xl p-6 sm:p-8 w-full max-w-lg border border-slate-200 mt-6'

// Shows the delivery details and the confirm button
function ConfirmDeliveryContent() {
  const token = useSearchParams().get('token') || ''
  const [order, setOrder] = useState<DeliveryOrder | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const busyRef = useRef(false)

  // Loads the order that belongs to this link
  useEffect(() => {
    if (!token) { setError('This delivery link is not complete.'); setLoading(false); return }
    let alive = true
    api<{ order: DeliveryOrder; message?: string }>(`/delivery/${encodeURIComponent(token)}`).then((r) => {
      if (!alive) return
      if (r.ok) setOrder(r.data.order)
      else setError(r.data?.message || 'This delivery link is not valid')
      setLoading(false)
    })
    return () => { alive = false }
  }, [token])

  // Confirms the delivery (opening the link alone never confirms anything)
  const confirmDelivery = async () => {
    if (busyRef.current || !order) return
    busyRef.current = true
    setConfirming(true)
    const r = await api<{ order: DeliveryOrder; message?: string; status?: string }>(`/delivery/${encodeURIComponent(token)}/confirm`, { method: 'POST' })
    setConfirming(false)
    busyRef.current = false
    if (r.ok) { setOrder({ ...order, status: 'delivered', deliveredAt: r.data.order.deliveredAt }); return }
    if (r.data?.status === 'delivered') { setOrder({ ...order, status: 'delivered' }); return }
    setError(r.data?.message || 'Something went wrong, please try again')
  }

  if (loading) return <main className={shell}><div className={card}><p className="text-slate-600">Loading...</p></div></main>

  if (error && !order) {
    return (
      <main className={shell}>
        <div className={`${card} text-center`}>
          <p className="text-4xl mb-3">⚠️</p>
          <h1 className="text-xl font-bold text-slate-800 mb-2">Cannot open this delivery</h1>
          <p className="text-slate-600">{error}</p>
        </div>
      </main>
    )
  }
  if (!order) return null

  if (order.status === 'delivered') {
    return (
      <main className={shell}>
        <div className={`${card} text-center`}>
          <p className="text-5xl mb-3">✅</p>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Delivery confirmed</h1>
          <p className="text-slate-600">Order #{order.number}{order.storeName ? ` from ${order.storeName}` : ''} is marked as delivered{order.deliveredAt ? ` on ${new Date(order.deliveredAt).toLocaleString()}` : ''}. Thank you!</p>
        </div>
      </main>
    )
  }

  if (order.status === 'cancelled') {
    return (
      <main className={shell}>
        <div className={`${card} text-center`}>
          <p className="text-4xl mb-3">🚫</p>
          <h1 className="text-xl font-bold text-slate-800 mb-2">Order cancelled</h1>
          <p className="text-slate-600">Order #{order.number}{order.storeName ? ` from ${order.storeName}` : ''} was cancelled by the store. Please do not deliver it.</p>
        </div>
      </main>
    )
  }

  const a = order.address || {}
  return (
    <main className={shell}>
      <div className={card}>
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 mb-1">FastStore delivery</p>
        <h1 className="text-2xl font-bold text-slate-800">Order #{order.number}</h1>
        {order.storeName && <p className="text-slate-500 mb-4">From {order.storeName}</p>}

        <dl className="divide-y divide-slate-100 border border-slate-200 rounded-xl mb-4 text-sm">
          <div className="flex gap-3 p-3"><dt className="w-28 shrink-0 text-slate-500">Customer</dt><dd className="font-semibold text-slate-800">{order.customerName}</dd></div>
          <div className="flex gap-3 p-3"><dt className="w-28 shrink-0 text-slate-500">Phone</dt><dd className="text-slate-800">{order.customerPhone ? <a className="text-indigo-600 font-semibold" href={`tel:${order.customerPhone}`}>{order.customerPhone}</a> : '-'}</dd></div>
          <div className="flex gap-3 p-3"><dt className="w-28 shrink-0 text-slate-500">Address</dt><dd className="text-slate-800">{[a.government, a.city, a.area, a.street].filter(Boolean).join(', ')}<br /><span className="text-slate-500">Building {a.buildingNumber || '-'} · Apt {a.departmentNumber || '-'}</span></dd></div>
          <div className="flex gap-3 p-3"><dt className="w-28 shrink-0 text-slate-500">Collect</dt><dd className="font-bold text-slate-900">{money(order.totalPrice || 0)} <span className="font-normal text-slate-500">({order.paymentMethod})</span></dd></div>
        </dl>

        <ul className="text-sm divide-y divide-slate-100 border border-slate-200 rounded-xl mb-6">
          {(order.products || []).map((p, i) => (
            <li key={i} className="flex justify-between gap-3 p-3"><span className="text-slate-800">{p.title}</span><span className="text-slate-500 shrink-0">{p.quantity} × {money(p.price)}</span></li>
          ))}
        </ul>

        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
        <button
          type="button"
          onClick={confirmDelivery}
          disabled={confirming}
          aria-busy={confirming}
          className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-lg shadow-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {confirming ? 'Confirming...' : 'Confirm delivery'}
        </button>
        <p className="text-xs text-slate-500 mt-3 text-center">Press this only after you hand the order to the customer and collect the payment.</p>
      </div>
    </main>
  )
}

// The page itself, wrapped in Suspense (it reads the token from the address)
export default function ConfirmDeliveryPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <ConfirmDeliveryContent />
    </Suspense>
  )
}
