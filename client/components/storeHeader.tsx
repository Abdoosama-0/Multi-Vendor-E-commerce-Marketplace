// Store page header
import { PLACEHOLDER_IMG, type StoreT } from '@/lib/api'

/** Cover banner + about card shown on the storefront's inner pages (products, categories). */
// Shows the store cover, logo and name
export default function StoreHeader({ store }: { store: StoreT }) {
  return (
    <>
      <header className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={store.coverImage || PLACEHOLDER_IMG} alt="" className="w-full h-40 md:h-60 object-cover" />
        <div className="absolute inset-0 bg-gray-900/70" />
        <div className="absolute bottom-0 left-0 right-0 max-w-7xl mx-auto px-4 md:px-8 pb-5 flex items-end gap-4 text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={store.logo} alt={`${store.name} logo`} className="w-16 h-16 md:w-24 md:h-24 rounded-2xl object-contain border-4 border-white shadow-xl bg-white" />
          <div>
            <h1 className="text-2xl md:text-4xl font-bold">{store.name}</h1>
            <span className="inline-block mt-1 text-xs bg-indigo-500 px-3 py-1 rounded-full font-semibold">{store.specialization}</span>
          </div>
        </div>
      </header>
      <section className="max-w-7xl mx-auto px-4 md:px-8 mt-6">
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 flex flex-col md:flex-row md:justify-between gap-4">
          <p className="text-slate-700 leading-relaxed whitespace-pre-line md:max-w-3xl">{store.description}</p>
          <ul className="text-sm text-slate-600 flex flex-col gap-1 shrink-0">
            {store.contact?.email && <li>✉️ {store.contact.email}</li>}
            {store.contact?.phone && <li>📞 {store.contact.phone}</li>}
            {store.contact?.address && <li>📍 {store.contact.address}</li>}
            {store.contact?.website && <li>🌐 <a className="text-indigo-600 hover:underline" href={store.contact.website} target="_blank" rel="noopener noreferrer nofollow">{store.contact.website}</a></li>}
          </ul>
        </div>
      </section>
    </>
  )
}
