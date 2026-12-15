// All products of a store with search, filtering and sorting
'use client'

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import UserProductCard from "../components/userproductcard";
import Loading from "@/components/loading";
import ErrorMessage from "@/components/errorMessage";
import StoreHeader from "@/components/storeHeader";
import { Pagination, inputCls } from "@/components/ui";
import { api, useFetch, type ProductT, type StoreT } from "@/lib/api";

type Category = { _id: string; name: string; productCount: number }

// Renders the products and filters
function Products() {
  const { storeSlug } = useParams<{ storeSlug: string }>()
  const sp = useSearchParams()
  const info = useFetch<{ store: StoreT; categories: Category[] }>(`/stores/${encodeURIComponent(storeSlug)}`)

  const [products, setProducts] = useState<ProductT[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loadingProducts, setLoadingProducts] = useState(true)

  const [page, setPage] = useState(1)
  const [category, setCategory] = useState(sp.get('category') || '')
  const [sort, setSort] = useState('newest')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  // follow ?category= when it changes (e.g. coming from the category carousel)
  // If the category in the URL changes: apply it and go back to page one
  useEffect(() => { setCategory(sp.get('category') || ''); setPage(1) }, [sp])

  // Waits for the user to stop typing before searching
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1) }, 350)
    return () => clearTimeout(t)
  }, [searchInput])

  // Loads products whenever the filters change
  useEffect(() => {
    if (!info.data) return
    const qs = new URLSearchParams({ page: String(page), sort })
    if (category) qs.set('category', category)
    if (search) qs.set('search', search)
    if (minPrice) qs.set('minPrice', minPrice)
    if (maxPrice) qs.set('maxPrice', maxPrice)
    setLoadingProducts(true)
    api(`/stores/${encodeURIComponent(storeSlug)}/products?${qs}`).then((r) => {
      if (r.ok) { setProducts(r.data.products); setTotal(r.data.totalProducts); setTotalPages(r.data.totalPages) }
      setLoadingProducts(false)
    })
  }, [info.data, storeSlug, page, category, sort, search, minPrice, maxPrice])

  if (info.loading) return <Loading />
  if (info.error || !info.data) return <ErrorMessage message={info.error?.status === 404 ? 'This store does not exist or is not available' : info.error?.message || ''} />
  const { store, categories } = info.data
  // Returns the category button style (selected or not)
  const pill = (active: boolean) => `px-4 py-1.5 rounded-full text-sm font-semibold border cursor-pointer ${active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'}`

  return (
    <div className="bg-slate-100 min-h-screen pb-10">
      <StoreHeader store={store} />
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col gap-6">
        <div className="flex flex-wrap gap-2 items-center">
          <button onClick={() => { setCategory(''); setPage(1) }} className={pill(!category)}>All</button>
          {categories.map((c) => (
            <button key={c._id} onClick={() => { setCategory(c._id); setPage(1) }} className={pill(category === c._id)}>
              {c.name} <span className="opacity-70">({c.productCount})</span>
            </button>
          ))}
          <Link href={`/${store.slug}/categories`} className="ml-auto text-indigo-600 font-semibold">All categories →</Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <input className={`${inputCls} col-span-2`} placeholder="Search products..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          <input className={inputCls} type="number" min={0} placeholder="Min price" value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(1) }} />
          <input className={inputCls} type="number" min={0} placeholder="Max price" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1) }} />
          <select className={inputCls} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name">Name</option>
          </select>
        </div>

        <main className="p-6 rounded-2xl shadow-lg bg-white">
          <h2 className="text-gray-600 mb-4">Total Products: <span className="font-medium">{total}</span></h2>
          {loadingProducts ? (
            <Loading />
          ) : products.length === 0 ? (
            <p className="m-6 text-center text-2xl font-semibold text-gray-700">No products found</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((el) => (
                <UserProductCard
                  key={el._id}
                  store={{ _id: store._id, name: store.name, slug: store.slug }}
                  slug={el.slug}
                  title={el.title}
                  image={el.imageUrls[0]}
                  productId={el._id}
                  price={el.price}
                  availableQuantity={el.quantity}
                />
              ))}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </main>
      </div>
    </div>
  );
}

// The page itself, wrapped in Suspense
export default function ProductsPage() {
  return <Suspense fallback={<Loading />}><Products /></Suspense>
}
