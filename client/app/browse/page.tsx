// Products of one category (e.g. Creatine) from all stores of one store type (e.g. Supplements),
// opened from the Categories menu next to the search bar
'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import UserProductCard from '../[storeSlug]/components/userproductcard'
import Loading from '@/components/loading'
import { Pagination, inputCls } from '@/components/ui'
import { api, type ProductT } from '@/lib/api'

type Result = ProductT & { store: { _id: string; name: string; slug: string } }

// Loads and shows the products for ?specialization= and ?category=
function BrowseCategory() {
  const sp = useSearchParams()
  const specialization = sp.get('specialization') || ''
  const category = sp.get('category') || ''

  const [products, setProducts] = useState<Result[]>([])
  const [total, setTotal] = useState(0)
  const [storeCount, setStoreCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('newest')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  // Another category starts from the first page
  useEffect(() => { setPage(1) }, [specialization, category])

  // Loads the products whenever the category or the filters change
  useEffect(() => {
    const qs = new URLSearchParams({ specialization, category, page: String(page), sort })
    if (minPrice) qs.set('minPrice', minPrice)
    if (maxPrice) qs.set('maxPrice', maxPrice)
    let alive = true
    setLoading(true); setMessage('')
    api(`/stores/browse/products?${qs}`).then((r) => {
      if (!alive) return
      if (r.ok) { setProducts(r.data.products); setTotal(r.data.totalProducts); setTotalPages(r.data.totalPages); setStoreCount(r.data.storeCount) }
      else { setProducts([]); setTotal(0); setMessage(r.data?.message || 'Could not load the products, please try again later.') }
      setLoading(false)
    })
    return () => { alive = false }
  }, [specialization, category, page, sort, minPrice, maxPrice])

  return (
    <div className="bg-slate-100 min-h-screen pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col gap-6">
        <header>
          <nav aria-label="Breadcrumb" className="text-sm text-slate-500 mb-1">
            <Link href="/stores" className="hover:text-indigo-600">Stores</Link>
            {specialization && <> / <Link href={`/stores?specialization=${encodeURIComponent(specialization)}`} className="hover:text-indigo-600">{specialization}</Link></>}
            {category && <> / <span className="text-slate-700 capitalize">{category}</span></>}
          </nav>
          <h1 className="text-3xl font-bold text-slate-800 capitalize">{category || 'Category'}</h1>
          {specialization && <p className="text-slate-600 mt-1">From all {specialization} stores on FastStore{storeCount ? ` (${storeCount} ${storeCount === 1 ? 'store' : 'stores'})` : ''}.</p>}
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <input className={inputCls} type="number" min={0} placeholder="Min price" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1) }} />
          <input className={inputCls} type="number" min={0} placeholder="Max price" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1) }} />
          <select className={`${inputCls} col-span-2 md:col-span-1`} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }} aria-label="Sort">
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name">Name</option>
          </select>
        </div>

        <main className="p-6 rounded-2xl shadow-lg bg-white">
          <h2 className="text-gray-600 mb-4">Products: <span className="font-medium">{loading ? '…' : total}</span></h2>
          {loading ? (
            <Loading />
          ) : message ? (
            <p className="m-6 text-center text-xl font-semibold text-red-600">{message}</p>
          ) : products.length === 0 ? (
            <div className="m-6 text-center">
              <p className="text-2xl font-semibold text-gray-700">No products in this category right now</p>
              <p className="text-slate-500 mt-2"><Link href="/stores" className="text-indigo-600 font-semibold">Browse the stores</Link> instead.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((el) => (
                <div key={el._id} className="flex flex-col">
                  <Link href={`/${el.store.slug}`} className="text-sm font-semibold text-indigo-600 hover:underline mb-1 truncate">{el.store.name}</Link>
                  <UserProductCard store={el.store} slug={el.slug} title={el.title} image={el.imageUrls[0]} productId={el._id} price={el.price} availableQuantity={el.quantity} />
                </div>
              ))}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </main>
      </div>
    </div>
  )
}

// useSearchParams needs a Suspense boundary
export default function BrowsePage() {
  return <Suspense fallback={<Loading />}><BrowseCategory /></Suspense>
}
