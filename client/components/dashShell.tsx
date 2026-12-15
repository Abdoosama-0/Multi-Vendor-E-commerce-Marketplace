// Shared dashboard layout (sidebar and content)
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

export type DashLink = { href: string; label: string; icon: string }

/** Sidebar layout shared by the seller dashboard and the platform admin. */
// Renders the sidebar and content
export default function DashShell({ title, subtitle, links, children }: { title: string; subtitle?: string; links: DashLink[]; children: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  // Checks whether this link is the current page
  const active = (href: string) => (href === links[0].href ? path === href : path.startsWith(href))
  return (
    <div className="min-h-[calc(100vh-64px)] bg-gray-50 md:flex">
      <button onClick={() => setOpen(!open)} className="md:hidden w-full bg-slate-800 text-white px-4 py-3 text-left font-semibold cursor-pointer">
        ☰ {title}
      </button>
      <aside className={`${open ? 'block' : 'hidden'} md:block md:w-60 shrink-0 bg-slate-800 text-slate-200 p-4`}>
        <p className="text-white font-bold text-lg leading-tight">{title}</p>
        {subtitle && <p className="text-xs text-slate-400 mb-4 truncate">{subtitle}</p>}
        <nav className="flex flex-col gap-1 mt-3">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={`px-3 py-2 rounded-lg flex gap-2 items-center transition ${active(l.href) ? 'bg-indigo-600 text-white' : 'hover:bg-slate-700'}`}>
              <span>{l.icon}</span>{l.label}
            </Link>
          ))}
        </nav>
      </aside>
      <section className="flex-1 p-4 md:p-8 min-w-0">{children}</section>
    </div>
  )
}
