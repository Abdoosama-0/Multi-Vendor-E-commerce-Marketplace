// Shared layout for the store owner dashboard
'use client'
import Link from 'next/link'
import { useFetch, type StoreT } from '@/lib/api'
import DashShell from '@/components/dashShell'
import Loading from '@/components/loading'
import { Card, StatusBadge } from '@/components/ui'

const LINKS = [
  { href: '/dashboard', label: 'Overview', icon: '📊' },
  { href: '/dashboard/products', label: 'Products', icon: '🛍️' },
  { href: '/dashboard/categories', label: 'Categories', icon: '🗂️' },
  { href: '/dashboard/inventory', label: 'Inventory', icon: '📦' },
  { href: '/dashboard/orders', label: 'Orders', icon: '🧾' },
  { href: '/dashboard/settings', label: 'Store settings', icon: '⚙️' },
]

// UI gate only: every /seller API call is authorised again on the server.
// Allows approved store owners only
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const me = useFetch<{ user: { role: string }; store: StoreT | null }>('/auth/me')
  if (me.loading) return <Loading />

  if (me.error?.status === 401 || me.error?.status === 403) {
    return <Gate title="Please log in" text="You need to be logged in to open the seller dashboard."><Link href="/auth/login" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-semibold">Log in</Link></Gate>
  }
  const store = me.data?.store
  const role = me.data?.user.role
  if (!store || (role !== 'STORE_OWNER' && role !== 'SUPER_ADMIN') || store.status !== 'APPROVED') {
    return (
      <Gate title={store ? `Your store is ${(store.status || "").toLowerCase()}` : "You don't have a store yet"} text={store ? 'The seller dashboard unlocks once your store is approved.' : 'Apply to become a seller and a platform administrator will review your store.'}>
        {store && <StatusBadge status={store.status!} />}
        <Link href="/create-store" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-semibold">{store ? 'View application' : 'Create a store'}</Link>
      </Gate>
    )
  }
  return <DashShell title="Seller dashboard" subtitle={store.name} links={LINKS}>{children}</DashShell>
}

// Message shown when access is not allowed
function Gate({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="p-6 flex justify-center">
      <Card className="max-w-lg w-full text-center flex flex-col items-center gap-3">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-slate-600">{text}</p>
        {children}
      </Card>
    </div>
  )
}
