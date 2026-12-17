import { getAccountState } from '@/lib/auth/account'
import { DashboardShell } from '@/components/layout/dashboard-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const state = await getAccountState()
  const entitlement = state.entitlement

  return (
    <DashboardShell
      isAdmin={state.isAdmin}
      email={state.email}
      account={{
        accountType: state.accountType,
        planName: entitlement?.plan?.name.en ?? entitlement?.planOnRecord?.name.en,
        trialDaysLeft: entitlement?.trialDaysLeft ?? null,
        planExpired: entitlement ? !entitlement.plan : false,
      }}
    >
      {children}
    </DashboardShell>
  )
}
