import { getAdminState } from '@/lib/auth/admin'
import { DashboardShell } from '@/components/layout/dashboard-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const state = await getAdminState()

  return (
    <DashboardShell isAdmin={state.isAdmin} email={state.email}>
      {children}
    </DashboardShell>
  )
}
