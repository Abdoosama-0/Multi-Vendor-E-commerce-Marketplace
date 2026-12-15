// Store products page
'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, useFetch, money, PLACEHOLDER_IMG, type ProductT } from '@/lib/api'
import { Async, Btn, Pagination, inputCls } from '@/components/ui'

type Res = { products: ProductT[]; currentPage: number; totalPages: number; totalProducts: number; deletedProductsCount: number }

// Lists products with search
export default function ProductsPage() {
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  // Waits for the user to stop typing before searching
  useEffect(() => { const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1) }, 350); return () => clearTimeout(t) }, [searchInput])
  const qs = new URLSearchParams({ page: String(page) })
  if (search) qs.set('search', search)
  const { data, error, loading, reload } = useFetch<Res>(`/seller/products?${qs}`)

  // Deletes a product
  const remove = async (p: ProductT) => {
    if (!confirm(`Delete "${p.title}"? You can restore it later from the deleted list.`)) return
    const r = await api(`/seller/products/${p._id}`, { method: 'DELETE' })
    if (!r.ok) alert(r.data.message)
    reload()
  }

  return (
    <div className="max-w-6xl flex flex-col gap-4">
      <header className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-3xl font-bold text-gray-800">Products</h1>
        <div className="flex gap-2">
          <Link href="/dashboard/products/deleted" className="px-4 py-2 rounded-xl bg-slate-100 font-semibold hover:bg-slate-200">Deleted{data ? ` (${data.deletedProductsCount})` : ''}</Link>
          <Link href="/dashboard/products/new" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700">+ Add product</Link>
        </div>
      </header>
      <input className={`${inputCls} md:max-w-sm`} placeholder="Search products..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
      <Async loading={loading} error={error}>
        {data && (data.products.length === 0 ? <p className="text-slate-600">No products yet.</p> : (
          <>
            <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-600 text-sm"><tr><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3" /></tr></thead>
                <tbody className="divide-y">
                  {data.products.map((p) => (
                    <tr key={p._id}>
                      <td className="p-3"><div className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.imageUrls[0] || PLACEHOLDER_IMG} alt="" className="w-12 h-12 rounded-lg object-cover" /><span className="font-medium">{p.title}</span></div></td>
                      <td className="p-3 text-slate-600">{typeof p.category === 'object' ? p.category?.name : ''}</td>
                      <td className="p-3">{money(p.price)}</td>
                      <td className={`p-3 font-semibold ${p.quantity === 0 ? 'text-red-600' : p.quantity <= 5 ? 'text-amber-600' : ''}`}>{p.quantity}</td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <Link href={`/dashboard/products/${p._id}`} className="text-indigo-600 font-semibold mr-4">Edit</Link>
                        <button onClick={() => remove(p)} className="text-red-500 font-semibold cursor-pointer">Delete</button>
                      </td>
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
