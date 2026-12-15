// Inventory page: view and update quantities
'use client'
import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { api, useFetch, PLACEHOLDER_IMG, type ProductT } from '@/lib/api'
import { Async, Btn, Pagination, inputCls } from '@/components/ui'

// Shows the products and their quantities
function Inventory() {
  const sp = useSearchParams()
  const [stock, setStock] = useState(sp.get('stock') || '')
  const [page, setPage] = useState(1)
  const qs = new URLSearchParams({ page: String(page), sort: 'stock' })
  if (stock) qs.set('stock', stock)
  const { data, error, loading, reload } = useFetch<{ products: ProductT[]; currentPage: number; totalPages: number }>(`/seller/products?${qs}`)
  const [edits, setEdits] = useState<Record<string, string>>({})

  // Saves the new quantity
  const save = async (p: ProductT) => {
    const r = await api(`/seller/products/${p._id}/stock`, { method: 'PATCH', body: { quantity: Number(edits[p._id]) } })
    if (!r.ok) { alert(r.data.message); return }
    setEdits((e) => { const n = { ...e }; delete n[p._id]; return n })
    reload()
  }
  return (
    <div className="max-w-5xl flex flex-col gap-4">
      <header className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-3xl font-bold text-gray-800">Inventory</h1>
        <select className={`${inputCls} !w-48`} value={stock} onChange={(e) => { setStock(e.target.value); setPage(1) }}>
          <option value="">All products</option><option value="low">Low stock</option><option value="out">Out of stock</option>
        </select>
      </header>
      <Async loading={loading} error={error}>
        {data && (data.products.length === 0 ? <p className="text-slate-600">No products match.</p> : (
          <>
            <ul className="bg-white rounded-2xl border shadow-sm divide-y">
              {data.products.map((p) => (
                <li key={p._id} className="p-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.imageUrls[0] || PLACEHOLDER_IMG} alt="" className="w-12 h-12 rounded-lg object-cover" />{p.title}</span>
                  <span className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${p.quantity === 0 ? 'text-red-600' : p.quantity <= 5 ? 'text-amber-600' : 'text-slate-500'}`}>{p.quantity === 0 ? 'out of stock' : `${p.quantity} in stock`}</span>
                    <input type="number" min={0} step={1} className={`${inputCls} !w-24 !p-2`} placeholder="New qty" value={edits[p._id] ?? ''} onChange={(e) => setEdits({ ...edits, [p._id]: e.target.value })} />
                    <Btn disabled={edits[p._id] === undefined || edits[p._id] === ''} onClick={() => save(p)}>Update</Btn>
                  </span>
                </li>
              ))}
            </ul>
            <Pagination page={data.currentPage} totalPages={data.totalPages} onChange={setPage} />
          </>
        ))}
      </Async>
    </div>
  )
}
// The page itself, wrapped in Suspense
export default function InventoryPage() { return <Suspense><Inventory /></Suspense> }
