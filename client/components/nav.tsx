// Top navigation bar (changes when you are inside a store)
'use client'

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import MobNav from "./mobNavMenu";
import SearchBar from "./searchBar";
import CategoriesMenu from "./categoriesMenu";
import { MdOutlineDashboard, MdOutlineStorefront, MdOutlineAdminPanelSettings } from "react-icons/md";
import { AiOutlineShoppingCart } from "react-icons/ai";
import { BsClipboardCheck } from "react-icons/bs";
import { FiLogIn, FiLogOut, FiUser } from "react-icons/fi";
import { api } from "@/lib/api";

// First URL segments that are app routes, i.e. NOT a storefront slug.
const APP_ROUTES = new Set(['', 'admin', 'dashboard', 'auth', 'cart', 'userdata', 'userorders', 'create-store', 'stores', 'search', 'browse', 'delivery'])
type Brand = { slug: string; name: string; logo: string }
const brandCache = new Map<string, Brand | null>()

export type NavLink = { href: string; label: string; icon: React.ReactNode; title: string }

// Shows links based on the user's state
export default function Nav() {
  const [isLogged, setIsLogged] = useState<boolean | null>(null)
  const [role, setRole] = useState<string>('CUSTOMER')
  const [store, setStore] = useState<{ status: string; slug: string } | null>(null)
  const [clicked, setClicked] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  // Inside a storefront (/<slug>, /<slug>/products/...) the navbar is branded with that store.
  const seg = (usePathname() || '/').split('/')[1]?.toLowerCase() ?? ''
  const storeSlug = APP_ROUTES.has(seg) ? null : seg
  const [brand, setBrand] = useState<Brand | null>(null)

  // Loads the store name and logo when inside a store
  useEffect(() => {
    if (!storeSlug) { setBrand(null); return }
    if (brandCache.has(storeSlug)) { setBrand(brandCache.get(storeSlug)!); return }
    let alive = true
    api(`/stores/${encodeURIComponent(storeSlug)}`).then((r) => {
      const b = r.ok ? { slug: r.data.store.slug, name: r.data.store.name, logo: r.data.store.logo } : null
      brandCache.set(storeSlug, b)
      if (alive) setBrand(b)
    })
    return () => { alive = false }
  }, [storeSlug])

  // Checks login state and user role
  useEffect(() => {
    // The role always comes from the server; localStorage is only a hint for the cart code.
    api('/auth/me').then((r) => {
      if (r.ok) {
        // A guest cart can still be in the browser after a Google login (that login cannot send it);
        // move it into the account, then reload the cart page so it shows the merged items.
        const guestCart = JSON.parse(localStorage.getItem('cart') || '[]')
        if (Array.isArray(guestCart) && guestCart.length > 0) {
          api('/mergeCart', { method: 'POST', body: { cart: guestCart } }).then((m) => {
            if (!m.ok) return
            localStorage.removeItem('cart')
            if (window.location.pathname === '/cart') window.location.reload()
          })
        }
        localStorage.setItem('isLogged', 'true')
        setIsLogged(true)
        setRole(r.data.user?.role || 'CUSTOMER')
        setStore(r.data.store || null)
      } else {
        localStorage.setItem('isLogged', 'false')
        setIsLogged(false)
      }
    })
  }, [])

  // Asks for confirmation before logging out
  const handleLogout = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    setClicked(false);
    setConfirmOut(true);
  };

  // Closes the confirmation with the Escape key
  useEffect(() => {
    if (!confirmOut) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loggingOut) setConfirmOut(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirmOut, loggingOut])

  // Logs out after the user answers "Yes"
  const doLogout = async () => {
    setLoggingOut(true)
    const r = await api('/logout', { method: 'POST' })
    if (!r.ok) { setLoggingOut(false); setConfirmOut(false); alert(r.data.message); return }
    localStorage.setItem('isLogged', 'false');
    localStorage.removeItem('isAdmin');
    window.location.href = '/';
  };

  const links: NavLink[] = [
    // the marketplace "stores" link is hidden while inside one store
    ...(brand ? [] : [{ href: '/stores', label: 'stores', title: 'browse stores', icon: <MdOutlineStorefront /> }]),
    { href: '/cart', label: 'cart', title: 'cart', icon: <AiOutlineShoppingCart /> },
  ]
  if (isLogged) {
    links.push(
      { href: '/userdata', label: 'userdata', title: 'user data', icon: <FiUser /> },
      { href: '/userOrders', label: 'orders', title: 'my orders', icon: <BsClipboardCheck /> },
    )
    if (role === 'SUPER_ADMIN') {
      links.push({ href: '/admin', label: 'admin', title: 'platform admin', icon: <MdOutlineAdminPanelSettings /> })
    }
    // the seller / apply link is hidden while browsing inside a storefront
    if (brand) {
      // nothing
    } else if (store?.status === 'APPROVED') {
      links.push({ href: '/dashboard', label: 'my store', title: 'seller dashboard', icon: <MdOutlineDashboard /> })
    } else if (store) {
      links.push({ href: '/create-store', label: `store: ${store.status.toLowerCase()}`, title: 'application status', icon: <MdOutlineDashboard /> })
    } else {
      links.push({ href: '/create-store', label: 'sell', title: 'create your store', icon: <MdOutlineDashboard /> })
    }
  } else if (isLogged === false) {
    links.push({ href: '/auth/login', label: 'login', title: 'log in', icon: <FiLogIn /> })
  }

  // with many links (signed in), show only icons until 2xl so the search bar keeps its width
  const labelClass = links.length > 3 ? 'hidden 2xl:inline' : 'hidden xl:inline'

  return (
    <main className="relative top-0 left-0 w-full h-[64px] bg-slate-900 border-b-2 border-slate-400/20 shadow-xl z-40 flex items-center text-2xl text-white font-bold justify-between">
      <div className="ml-10 w-fit">
        {brand ? (
          <div className="flex items-end gap-2">
            <Link href={`/${brand.slug}`} aria-label={brand.name} title={brand.name} onClick={() => setClicked(false)} className="hover:opacity-90 transition">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.logo} alt={brand.name} className="h-18 max-w-600 w-auto object-contain" />
            </Link>
            <Link href="/" className="text-sm font-semibold leading-none text-slate-200 hover:text-indigo-300 pb-1 whitespace-nowrap">by fast store</Link>
          </div>
        ) : (
          <Link href="/" aria-label="FastStore home" onClick={() => setClicked(false)} className="flex items-center justify-center h-11 w-44  rounded-lg overflow-hidden hover:opacity-90 transition">
            {/* the logo file has wide transparent margins: it is scaled up inside a fixed pill so the wordmark fills it */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo3.png" alt="FastStore" className="h-28 w-auto max-w-none shrink-0" />
          </Link>
        )}
      </div>

      <div className="hidden lg:flex mr-6 xl:mr-10 justify-end items-center w-full min-w-0 gap-5 xl:gap-8">
        <Suspense fallback={null}><SearchBar className="flex-1 min-w-0 max-w-md ml-6" /></Suspense>
        <CategoriesMenu />
        {links.map((l) => (
          <Link key={l.href} className="hover:text-indigo-400 flex items-center gap-1" title={l.title} href={l.href}>
            {l.icon}<span className={labelClass}>{l.label}</span>
          </Link>
        ))}
        {isLogged && (
          <h1 className="hover:text-indigo-400 cursor-pointer flex items-center gap-1" title="Log out" onClick={handleLogout}>
            <FiLogOut /><span className={labelClass}>Log out</span>
          </h1>
        )}
      </div>

      <MobNav links={links} isLogged={isLogged} logout={handleLogout} clicked={clicked} setClicked={setClicked} />

      {confirmOut && (
        <div onClick={() => !loggingOut && setConfirmOut(false)} className="fixed inset-0 z-50 bg-slate-900/90 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true" aria-labelledby="logout-title" className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 text-center">
            <FiLogOut className="mx-auto text-4xl text-red-500 mb-3" aria-hidden="true" />
            <h2 id="logout-title" className="text-lg font-bold text-slate-800 mb-6">Are you sure you want to log out?</h2>
            <div className="flex gap-3 justify-center">
              <button type="button" onClick={doLogout} disabled={loggingOut} className="px-6 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-base font-semibold cursor-pointer disabled:opacity-60">{loggingOut ? 'Logging out...' : 'Yes'}</button>
              <button type="button" onClick={() => setConfirmOut(false)} disabled={loggingOut} autoFocus className="px-6 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-base font-semibold cursor-pointer">No</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
