// Store card used in store lists
import Link from 'next/link'
import type { StoreT } from '@/lib/api'

// Shows the store cover, logo and description
export default function StoreCard({ store }: { store: StoreT }) {
  return (
    <Link
      href={`/${store.slug}`}
      className="group bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden flex flex-col hover:shadow-xl transition"
    >
      <div className="relative h-36 bg-slate-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={store.coverImage} alt={`${store.name} cover`} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
        {store.isFeatured && (
          <span className="absolute top-2 right-2 bg-amber-400 text-slate-900 text-xs font-bold px-2 py-1 rounded-full">★ Featured</span>
        )}
      </div>
      <div className="px-4 pb-4 -mt-8 flex flex-col gap-2 flex-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={store.logo} alt={`${store.name} logo`} className="relative z-10 w-16 h-16 rounded-xl object-cover border-4 border-white shadow bg-white" />
        <h3 className="text-xl font-bold text-slate-900">{store.name}</h3>
        <span className="text-xs w-fit bg-indigo-100 text-indigo-700 font-semibold px-2 py-0.5 rounded-full">{store.specialization}</span>
        <p className="text-sm text-slate-600 line-clamp-2 flex-1">{store.description}</p>
        <span className="mt-2 text-center bg-slate-900 group-hover:bg-indigo-600 text-white font-semibold rounded-xl py-2 transition">Visit store</span>
      </div>
    </Link>
  )
}
