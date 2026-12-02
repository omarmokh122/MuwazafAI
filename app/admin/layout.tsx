import { redirect } from 'next/navigation'
import { getAdminState } from '@/lib/auth/admin'
import { AdminShell } from '@/components/admin/admin-shell'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const state = await getAdminState()
  if (!state.isAdmin) redirect('/dashboard')

  return <AdminShell email={state.email}>{children}</AdminShell>
}
