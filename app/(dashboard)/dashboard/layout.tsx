import { redirect } from 'next/navigation'
import { getAccountState } from '@/lib/auth/account'

// Company accounts have their own home: the hiring dashboard.
export default async function CandidateDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const account = await getAccountState()
  if (account.accountType === 'company') redirect('/company')
  return children
}
