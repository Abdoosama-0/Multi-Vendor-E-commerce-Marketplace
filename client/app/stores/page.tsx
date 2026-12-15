// All stores with search and specialization filtering
'use client'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Loading from '@/components/loading'
import StoreCard from '@/components/storeCard'
import { Pagination, inputCls } from '@/components/ui'
import { api, type StoreT } from '@/lib/api'

type Spec = { name: string; count: number }

// Returns the specialization button style (selected or not)
const pill = (active: boolean) =>
  `px-4 py-1.5 rounded-full text-sm font-semibold border cursor-pointer ${active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'}`

// Renders the stores and filters
function AllStores() {
  const router = useRouter()
  const sp = useSearchParams()
  const [searchInput, setSearchInput] = useState(sp.get('search') || '')
  const [search, setSearch] = useState(sp.get('search') || '')
  const [spec, setSpec] = useState(sp.get('specialization') || '')
  const [sort, setSort] = useState(sp.get('sort') || 'newest')
  const [page, setPage] = useState(1)

  const [specs, setSpecs] = useState<Spec[]>([])
  const [stores, setStores] = useState<StoreT[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  // Loads the specializations
  useEffect(() => {
    api('/stores/specializations').then((r) => r.ok && setSpecs(r.data.specializations))
  }, [])

  // Waits for the user to stop typing before searching
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1) }, 350)
    return () => clearTimeout(t)
  }, [searchInput])

  // Loads the stores and keeps the filters in the URL
  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), sort })
    if (search) qs.set('search', search)
    if (spec) qs.set('specialization', spec)
    // keep the filters in the URL so the page can be shared / reloaded
    const url = new URLSearchParams()
    if (search) url.set('search', search)
    if (spec) url.set('specialization', spec)
    if (sort !== 'newest') url.set('sort', sort)
    router.replace(url.toString() ? `/stores?${url}` : '/stores', { scroll: false })

    setLoading(true)
    api(`/stores?${qs}`).then((r) => {
      if (r.ok) { setStores(r.data.stores); setTotal(r.data.totalStores); setTotalPages(r.data.totalPages); setMessage('') }
      else setMessage(r.data.message)
      setLoading(false)
    })
  }, [search, spec, sort, page, router])

  const hasFilters = !!(search || spec || sort !== 'newest')
  // Clears all filters
  const reset = () => { setSearchInput(''); setSearch(''); setSpec(''); setSort('newest'); setPage(1) }

  return (
    <main className="bg-slate-100 min-h-screen py-10 px-4 md:px-12">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <header>
          <h1 className="text-4xl font-bold text-slate-900">All stores</h1>
          <p className="text-slate-600 mt-1">Browse every store on FastStore and filter by what they sell.</p>
        </header>

        <div className="flex flex-col md:flex-row gap-3">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search stores by name or description..."
            className={`${inputCls} md:max-w-xl`}
          />
          <select className={`${inputCls} md:!w-52`} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
            <option value="newest">Newest first</option>
            <option value="name">Name (A-Z)</option>
          </select>
          {hasFilters && <button onClick={reset} className="text-indigo-600 font-semibold cursor-pointer">Clear filters</button>}
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={() => { setSpec(''); setPage(1) }} className={pill(!spec)}>All</button>
          {specs.filter((s) => s.count > 0 || s.name === spec).map((s) => (
            <button key={s.name} onClick={() => { setSpec(s.name); setPage(1) }} className={pill(spec === s.name)}>
              {s.name} <span className="opacity-70">({s.count})</span>
            </button>
          ))}
        </div>

        {loading ? (
          <Loading />
        ) : message ? (
          <p className="text-red-600">{message}</p>
        ) : stores.length === 0 ? (
          <p className="text-slate-600 text-lg py-10 text-center">No stores match your filters.</p>
        ) : (
          <>
            <p className="text-slate-600">{total} store{total === 1 ? '' : 's'} found</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">{stores.map((s) => <StoreCard key={s._id} store={s} />)}</div>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </>
        )}
      </div>
    </main>
  )
}

// The page itself, wrapped in Suspense
export default function StoresPage() {
  return <Suspense fallback={<Loading />}><AllStores /></Suspense>
}
