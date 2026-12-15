// Stores section on the home page: shows the newest stores
'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import HeroCarousel from '@/components/heroCarousel'
import { api, type StoreT } from '@/lib/api'

/** Homepage stores section: one approved store at a time. The full list lives on /stores. */
// Fetches the stores and shows them as cards
const Stores = () => {
  const [stores, setStores] = useState<StoreT[] | null>(null)
  const [failed, setFailed] = useState(false)

  // Loads the stores when the section mounts
  useEffect(() => {
    // The API only ever returns APPROVED stores.
    api('/stores?limit=48&sort=newest').then((r) => (r.ok ? setStores(r.data.stores) : setFailed(true)))
  }, [])

  if (failed) return <section id="stores" className="bg-slate-900 text-white text-center py-20">Could not load stores, please try again later.</section>
  if (!stores) return <section id="stores" className="h-[calc(100vh-64px)] min-h-[620px] bg-slate-900 animate-pulse" />
  if (stores.length === 0) {
    return (
      <section id="stores" className="bg-slate-900 text-white text-center py-24 px-4 flex flex-col items-center gap-4">
        <h2 className="text-3xl font-bold">No stores yet</h2>
        <Link href="/create-store" className="bg-white text-gray-900 px-8 py-3 rounded-lg font-semibold hover:bg-gray-200 transition">Be the first to open one</Link>
      </section>
    )
  }

  return (
    <div id="stores">
      <HeroCarousel
        label="Stores"
        footerHref="/stores"
        footerLabel="Browse all stores"
        slides={stores.map((s) => ({
          id: s._id,
          cover: s.coverImage,
          logo: s.logo,
          title: s.name,
          badge: s.specialization,
          description: s.description,
          ctaHref: `/${s.slug}`,
          ctaLabel: 'Browse products',
        }))}
      />
    </div>
  )
}
export default Stores
