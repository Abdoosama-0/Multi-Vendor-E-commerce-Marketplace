// Marketplace search bar: choose what to search (products, stores, categories or store type),
// see quick results under the bar while typing, and press Enter for the full /search page
'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { FiSearch } from 'react-icons/fi'
import { api, PLACEHOLDER_IMG } from '@/lib/api'

export const SEARCH_TYPES = [
  { value: 'products', label: 'Products' },
  { value: 'stores', label: 'Stores' },
  { value: 'categories', label: 'Categories' },
  { value: 'specializations', label: 'Store type' },
] as const
export type SearchType = (typeof SEARCH_TYPES)[number]['value']
export const isSearchType = (v: string | null): v is SearchType => SEARCH_TYPES.some((t) => t.value === v)

type Suggestion = {
  _id?: string
  title?: string; slug?: string; price?: number; imageUrls?: string[] // product
  name?: string; logo?: string; specialization?: string // store, category, specialization
  categoryPhoto?: string; count?: number
  store?: { _id: string; name: string; slug: string }
}

// One quick result: picture, name and a short detail, linking to the right page
function SuggestionRow({ type, s, onPick }: { type: SearchType; s: Suggestion; onPick: () => void }) {
  let href = '/', img: string | null = null, title = '', detail = ''
  if (type === 'products') { href = `/${s.store?.slug}/products/${s.slug}`; img = s.imageUrls?.[0] || PLACEHOLDER_IMG; title = s.title || ''; detail = `${s.price} EGP · ${s.store?.name}` }
  else if (type === 'stores') { href = `/${s.slug}`; img = s.logo || PLACEHOLDER_IMG; title = s.name || ''; detail = s.specialization || '' }
  else if (type === 'categories') { href = `/${s.store?.slug}/products?category=${s._id}`; img = s.categoryPhoto || null; title = s.name || ''; detail = `in ${s.store?.name}` }
  else { href = `/stores?specialization=${encodeURIComponent(s.name || '')}`; title = s.name || ''; detail = `${s.count} ${s.count === 1 ? 'store' : 'stores'}` }
  return (
    <li>
      <Link href={href} onClick={onPick} className="flex items-center gap-3 px-3 py-2 hover:bg-indigo-50 text-left">
        {img
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={img} alt="" className="w-10 h-10 rounded-lg object-cover border bg-white shrink-0" />
          : <span className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold shrink-0">{title.charAt(0).toUpperCase()}</span>}
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-slate-800 truncate">{title}</span>
          <span className="block text-xs text-slate-500 truncate">{detail}</span>
        </span>
      </Link>
    </li>
  )
}

// Renders the search bar; `onSearch` lets the mobile menu close itself
export default function SearchBar({ className = '', onSearch }: { className?: string; onSearch?: () => void }) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const [q, setQ] = useState('')
  const [type, setType] = useState<SearchType>('products')
  const [items, setItems] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // On the results page the bar shows the current search and type
  useEffect(() => {
    if (pathname !== '/search') return
    setQ(sp.get('q') || '')
    const t = sp.get('type')
    if (isSearchType(t)) setType(t)
  }, [pathname, sp])

  // Closes the quick results when the page changes
  useEffect(() => { setOpen(false) }, [pathname])

  // Loads quick results shortly after the user stops typing
  useEffect(() => {
    const text = q.trim()
    if (!text) { setItems([]); setLoading(false); return }
    setLoading(true)
    let alive = true
    const t = setTimeout(() => {
      api(`/stores/search/suggest?${new URLSearchParams({ q: text, type })}`).then((r) => {
        if (!alive) return
        setItems(r.ok ? r.data.items : [])
        setLoading(false)
      })
    }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [q, type])

  // Closes the quick results on a click outside the bar
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const done = () => { setOpen(false); onSearch?.() }
  // Opens the full results page
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = q.trim()
    if (!text) return
    router.push(`/search?${new URLSearchParams({ q: text, type })}`)
    done()
  }

  const text = q.trim()
  const typeLabel = SEARCH_TYPES.find((t) => t.value === type)!.label.toLowerCase()
  return (
    <div ref={box} className={`relative ${className}`} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}>
      <form onSubmit={submit} role="search" className="flex items-stretch rounded-full bg-white border border-slate-300 focus-within:ring-2 focus-within:ring-indigo-400">
        <select
          value={type}
          onChange={(e) => { setType(e.target.value as SearchType); setOpen(true) }}
          aria-label="Search in"
          className="rounded-l-full bg-slate-100 text-slate-700 text-sm font-semibold pl-3 pr-1 border-r border-slate-300 outline-none cursor-pointer"
        >
          {SEARCH_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <input
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          maxLength={80}
          placeholder={`Search ${typeLabel}...`}
          aria-label={`Search ${typeLabel}`}
          autoComplete="off"
          className="flex-1 min-w-0 bg-transparent text-slate-800 text-base font-normal pl-3 pr-1 py-2 outline-none"
        />
        <button type="submit" aria-label="Search" title="Search" className="m-1 w-9 h-9 shrink-0 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center cursor-pointer">
          <FiSearch size={18} />
        </button>
      </form>

      {open && text && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
          {loading && items.length === 0 ? (
            <p className="px-3 py-3 text-sm text-slate-500">Searching...</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-3 text-sm text-slate-500">No {typeLabel} found for &ldquo;{text}&rdquo;</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {items.map((s, i) => <SuggestionRow key={s._id || s.name || i} type={type} s={s} onPick={done} />)}
            </ul>
          )}
          <Link href={`/search?${new URLSearchParams({ q: text, type })}`} onClick={done} className="block px-3 py-2 text-sm font-semibold text-indigo-600 bg-slate-50 hover:bg-indigo-50 border-t border-slate-200">
            See all results for &ldquo;{text}&rdquo; →
          </Link>
        </div>
      )}
    </div>
  )
}
