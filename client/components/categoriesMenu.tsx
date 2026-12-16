// "Categories" button next to the search bar: opens a menu of store types (Supplements,
// Electronics, ...) without leaving the page; a store type opens its categories underneath,
// and a category opens the page with its products from all stores of that type
'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BiCategory } from 'react-icons/bi'
import { FiChevronDown } from 'react-icons/fi'
import { api } from '@/lib/api'

type MenuCategory = { name: string; productCount: number }
type MenuSpec = { name: string; storeCount: number; categories: MenuCategory[] }

// Link to the products of one category in one store type
export const browseHref = (specialization: string, category: string) =>
  `/browse?${new URLSearchParams({ specialization, category })}`

// The list of store types; each one opens its categories underneath
export function CategoriesList({ onPick }: { onPick?: () => void }) {
  const [specs, setSpecs] = useState<MenuSpec[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [openSpec, setOpenSpec] = useState<string | null>(null)

  // Loads the menu when it is first shown
  useEffect(() => {
    api('/stores/browse/menu').then((r) => { if (r.ok) setSpecs(r.data.specializations); else setFailed(true) })
  }, [])

  if (failed) return <p className="px-4 py-3 text-sm text-red-600">Could not load the categories.</p>
  if (!specs) return <p className="px-4 py-3 text-sm text-slate-500">Loading...</p>
  if (specs.length === 0) return <p className="px-4 py-3 text-sm text-slate-500">No categories yet.</p>
  return (
    <ul className="divide-y divide-slate-100">
      {specs.map((s) => {
        const isOpen = openSpec === s.name
        return (
          <li key={s.name}>
            <button
              type="button"
              onClick={() => setOpenSpec(isOpen ? null : s.name)}
              aria-expanded={isOpen}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer hover:bg-indigo-50 ${isOpen ? 'bg-indigo-50' : ''}`}
            >
              <span>
                <span className="block text-base font-bold text-slate-800">{s.name}</span>
                <span className="block text-xs font-normal text-slate-500">{s.storeCount} {s.storeCount === 1 ? 'store' : 'stores'} · {s.categories.length} {s.categories.length === 1 ? 'category' : 'categories'}</span>
              </span>
              <FiChevronDown className={`text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {isOpen && (
              <div className="bg-slate-50 px-4 py-3 flex flex-col gap-2">
                {s.categories.length === 0 ? (
                  <p className="text-sm text-slate-500">No categories in this store type yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {s.categories.map((c) => (
                      <Link
                        key={c.name}
                        href={browseHref(s.name, c.name)}
                        onClick={onPick}
                        className="px-3 py-1.5 rounded-full bg-white border border-slate-300 hover:border-indigo-500 hover:text-indigo-700 text-sm font-semibold text-slate-700 capitalize"
                      >
                        {c.name} <span className="font-normal text-slate-500">({c.productCount})</span>
                      </Link>
                    ))}
                  </div>
                )}
                <Link href={`/stores?specialization=${encodeURIComponent(s.name)}`} onClick={onPick} className="text-sm font-semibold text-indigo-600 hover:underline w-fit">
                  All {s.name} stores →
                </Link>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

// The button and its drop-down panel (desktop navigation bar)
export default function CategoriesMenu() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  // Closes the menu when the page changes
  useEffect(() => { setOpen(false) }, [pathname])

  // Closes the menu on a click outside it or with the Escape key
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Categories"
        title="Categories"
        className={`flex items-center gap-1 hover:text-indigo-400 cursor-pointer ${open ? 'text-indigo-400' : ''}`}
      >
        <BiCategory /><span className="hidden xl:inline">categories</span><FiChevronDown className={`text-base transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-4 w-80 max-h-[70vh] overflow-y-auto z-50 bg-white text-slate-800 font-normal text-base rounded-xl shadow-2xl border border-slate-200">
          <CategoriesList onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}
