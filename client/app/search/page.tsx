// Search results for products, stores, categories or store types across all of FastStore
'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import UserProductCard from '../[storeSlug]/components/userproductcard'
import Loading from '@/components/loading'
import StoreCard from '@/components/storeCard'
import { SEARCH_TYPES, isSearchType, type SearchType } from '@/components/searchBar'
import { Pagination, inputCls } from '@/components/ui'
import { api, type ProductT, type StoreT } from '@/lib/api'

type ProductResult = ProductT & { store: { _id: string; name: string; slug: string } }
type CategoryResult = { _id: string; name: string; description?: string; categoryPhoto?: string; productCount: number; store: { _id: string; name: string; slug: string; logo?: string } }

// Where each type is loaded from, and the name of its list and total in the answer
const SOURCES: Record<SearchType, { path: string; list: string; total: string; noun: string }> = {
  products: { path: '/stores/search/products', list: 'products', total: 'totalProducts', noun: 'products' },
  stores: { path: '/stores/search/stores', list: 'stores', total: 'totalStores', noun: 'stores' },
  categories: { path: '/stores/search/categories', list: 'categories', total: 'totalCategories', noun: 'categories' },
  specializations: { path: '/stores/search/stores', list: 'stores', total: 'totalStores', noun: 'stores' },
}

// Returns the type tab style (selected or not)
const pill = (active: boolean) =>
  `px-4 py-1.5 rounded-full text-sm font-semibold border cursor-pointer ${active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'}`

// Loads and shows the results for ?q= and ?type=
function Results() {
  const router = useRouter()
  const sp = useSearchParams()
  const q = (sp.get('q') || '').trim()
  const t = sp.get('type')
  const type: SearchType = isSearchType(t) ? t : 'products'

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [results, setResults] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('newest')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  // A new search or type starts from the first page
  useEffect(() => { setPage(1) }, [q, type])

  // Loads the results whenever the search, the type or the filters change
  useEffect(() => {
    if (!q) { setResults([]); setTotal(0); setTotalPages(1); setLoading(false); return }
    const src = SOURCES[type]
    const qs = new URLSearchParams({ q, page: String(page) })
    if (type === 'products') {
      qs.set('sort', sort)
      if (minPrice) qs.set('minPrice', minPrice)
      if (maxPrice) qs.set('maxPrice', maxPrice)
    }
    if (type === 'specializations') qs.set('by', 'specialization')
    let alive = true
    setLoading(true); setFailed(false)
    api(`${src.path}?${qs}`).then((r) => {
      if (!alive) return
      if (r.ok) { setResults(r.data[src.list]); setTotal(r.data[src.total]); setTotalPages(r.data.totalPages) }
      else setFailed(true)
      setLoading(false)
    })
    return () => { alive = false }
  }, [q, type, page, sort, minPrice, maxPrice])

  // Switches the type and keeps it in the URL
  const changeType = (next: SearchType) => router.replace(`/search?${new URLSearchParams({ q, type: next })}`, { scroll: false })
  const noun = SOURCES[type].noun

  return (
    <div className="bg-slate-100 min-h-screen pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col gap-6">
        <header>
          <h1 className="text-3xl font-bold text-slate-800">{q ? <>Results for &ldquo;{q}&rdquo;</> : 'Search'}</h1>
          <p className="text-slate-600 mt-1">{q ? 'Searching all stores on FastStore.' : 'Type what you are looking for in the search bar above.'}</p>
        </header>

        {q && (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Search in">
            {SEARCH_TYPES.map((s) => (
              <button key={s.value} role="tab" aria-selected={type === s.value} onClick={() => changeType(s.value)} className={pill(type === s.value)}>{s.label}</button>
            ))}
          </div>
        )}

        {q && type === 'products' && (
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
        )}

        {q && (
          <main className="p-6 rounded-2xl shadow-lg bg-white">
            <h2 className="text-gray-600 mb-4">{noun.charAt(0).toUpperCase() + noun.slice(1)} found: <span className="font-medium">{loading ? '…' : total}</span></h2>
            {loading ? (
              <Loading />
            ) : failed ? (
              <p className="m-6 text-center text-xl font-semibold text-red-600">Search failed, please try again later.</p>
            ) : results.length === 0 ? (
              <div className="m-6 text-center">
                <p className="text-2xl font-semibold text-gray-700">No {noun} found</p>
                <p className="text-slate-500 mt-2">Try a shorter or different word, another type above, or <Link href="/stores" className="text-indigo-600 font-semibold">browse the stores</Link>.</p>
              </div>
            ) : type === 'products' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                {(results as ProductResult[]).map((el) => (
                  <div key={el._id} className="flex flex-col">
                    <Link href={`/${el.store.slug}`} className="text-sm font-semibold text-indigo-600 hover:underline mb-1 truncate">{el.store.name}</Link>
                    <UserProductCard store={el.store} slug={el.slug} title={el.title} image={el.imageUrls[0]} productId={el._id} price={el.price} availableQuantity={el.quantity} />
                  </div>
                ))}
              </div>
            ) : type === 'categories' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(results as CategoryResult[]).map((c) => (
                  <Link key={c._id} href={`/${c.store.slug}/products?category=${c._id}`} className="flex items-center gap-4 p-3 rounded-2xl border border-slate-200 hover:shadow-md hover:border-indigo-300 transition">
                    {c.categoryPhoto
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={c.categoryPhoto} alt="" className="w-16 h-16 rounded-xl object-cover border shrink-0" />
                      : <span className="w-16 h-16 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl font-bold shrink-0">{c.name.charAt(0).toUpperCase()}</span>}
                    <span className="min-w-0">
                      <span className="block font-bold text-slate-800 truncate">{c.name}</span>
                      <span className="block text-sm text-indigo-600 truncate">{c.store.name}</span>
                      <span className="block text-xs text-slate-500">{c.productCount} {c.productCount === 1 ? 'product' : 'products'}</span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {(results as StoreT[]).map((s) => <StoreCard key={s._id} store={s} />)}
              </div>
            )}
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </main>
        )}
      </div>
    </div>
  )
}

// useSearchParams needs a Suspense boundary
export default function SearchPage() {
  return <Suspense fallback={<Loading />}><Results /></Suspense>
}
