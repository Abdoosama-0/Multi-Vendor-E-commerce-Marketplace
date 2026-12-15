// Deleted products and restoring them
'use client'
import Link from 'next/link'
import { useState } from 'react'
import { api, useFetch, PLACEHOLDER_IMG, type ProductT } from '@/lib/api'
import { Async, Btn, Pagination, inputCls } from '@/components/ui'

// Lists deleted products
export default function DeletedProducts() {
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useFetch<{ products: ProductT[]; currentPage: number; totalPages: number }>(`/seller/products/deleted?page=${page}`)
  const [qty, setQty] = useState<Record<string, string>>({})

  // Restores a product with a new quantity
  const restore = async (p: ProductT) => {
    const r = await api(`/seller/products/${p._id}/restore`, { method: 'POST', body: { quantity: Number(qty[p._id]) } })
    if (!r.ok) alert(r.data.message)
    reload()
  }
  return (
    <div className="max-w-4xl flex flex-col gap-4">
      <header className="flex justify-between items-center"><h1 className="text-3xl font-bold text-gray-800">Deleted products</h1><Link href="/dashboard/products" className="text-indigo-600 font-semibold">← Back</Link></header>
      <Async loading={loading} error={error}>
        {data && (data.products.length === 0 ? <p className="text-slate-600">Nothing here.</p> : (
          <>
            <ul className="bg-white rounded-2xl border shadow-sm divide-y">
              {data.products.map((p) => (
                <li key={p._id} className="p-3 flex flex-wrap items-center gap-3 justify-between">
                  <span className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.imageUrls[0] || PLACEHOLDER_IMG} alt="" className="w-12 h-12 rounded-lg object-cover" />{p.title}</span>
                  <span className="flex gap-2 items-center">
                    <input type="number" min={1} placeholder="Quantity" className={`${inputCls} !w-28 !p-2`} value={qty[p._id] || ''} onChange={(e) => setQty({ ...qty, [p._id]: e.target.value })} />
                    <Btn tone="success" disabled={!(Number(qty[p._id]) >= 1)} onClick={() => restore(p)}>Restore</Btn>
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
