import { requireCompanyArea } from '@/lib/auth/account'

// Hiring workspace: candidate accounts and demo sessions are sent to their own dashboard.
export default async function CompanyAreaLayout({ children }: { children: React.ReactNode }) {
  await requireCompanyArea()
  return children
}
