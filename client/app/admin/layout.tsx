// Shared layout for admin pages with the sidebar
'use client'
import Link from 'next/link'
import { useFetch } from '@/lib/api'
import DashShell from '@/components/dashShell'
import Loading from '@/components/loading'
import { Card } from '@/components/ui'

const LINKS = [
  { href: '/admin', label: 'Overview', icon: '📊' },
  { href: '/admin/stores', label: 'Stores', icon: '🏪' },
  { href: '/admin/users', label: 'Users', icon: '👥' },
  { href: '/admin/orders', label: 'Orders', icon: '🧾' },
  { href: '/admin/settings', label: 'Platform settings', icon: '⚙️' },
]

// UI gate only: every /admin API call is authorised again on the server (SUPER_ADMIN from the database).
// Blocks non-admins and renders the dashboard
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = useFetch<{ user: { role: string } }>('/auth/me')
  if (me.loading) return <Loading />
  if (me.data?.user.role !== 'SUPER_ADMIN') {
    return (
      <div className="p-6 flex justify-center">
        <Card className="max-w-md w-full text-center flex flex-col items-center gap-3">
          <h1 className="text-2xl font-bold">Administrators only</h1>
          <p className="text-slate-600">{me.error?.status === 401 ? 'Please log in with an administrator account.' : 'Your account does not have access to this area.'}</p>
          <Link href={me.error?.status === 401 ? '/auth/login' : '/'} className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-semibold">{me.error?.status === 401 ? 'Log in' : 'Go home'}</Link>
        </Card>
      </div>
    )
  }
  return <DashShell title="Platform admin" subtitle="FastStore" links={LINKS}>{children}</DashShell>
}
