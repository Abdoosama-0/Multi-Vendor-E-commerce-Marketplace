// All categories of a store
'use client'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import Loading from '@/components/loading'
import ErrorMessage from '@/components/errorMessage'
import StoreHeader from '@/components/storeHeader'
import { useFetch, type StoreT } from '@/lib/api'

type Category = { _id: string; name: string; description?: string; categoryPhoto?: string; productCount: number }

// Fetches and shows the store categories
export default function AllCategories() {
  const { storeSlug } = useParams<{ storeSlug: string }>()
  const { data, error, loading } = useFetch<{ store: StoreT; categories: Category[] }>(`/stores/${encodeURIComponent(storeSlug)}`)
  if (loading) return <Loading />
  if (error || !data) return <ErrorMessage message={error?.status === 404 ? 'This store does not exist or is not available' : error?.message || ''} />
  const { store, categories } = data

  return (
    <div className="bg-slate-100 min-h-screen pb-12">
      <StoreHeader store={store} />
      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl font-bold text-slate-900">All categories</h2>
          <Link href={`/${store.slug}/products`} className="bg-slate-900 hover:bg-indigo-600 text-white font-semibold px-5 py-2 rounded-xl transition">All products</Link>
        </div>
        {categories.length === 0 ? (
          <p className="text-slate-600 text-lg">This store has no categories yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((c) => (
              <Link key={c._id} href={`/${store.slug}/products?category=${c._id}`} className="group bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden hover:shadow-xl transition flex flex-col">
                <div className="h-40 bg-slate-100 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.categoryPhoto || store.logo} alt={c.name} className="h-full w-full object-contain p-3 group-hover:scale-105 transition duration-300" />
                </div>
                <div className="p-4 flex flex-col gap-1 flex-1">
                  <h3 className="text-xl font-bold text-slate-900">{c.name}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2 flex-1">{c.description}</p>
                  <span className="text-xs text-indigo-600 font-semibold mt-1">{c.productCount} product{c.productCount === 1 ? '' : 's'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
