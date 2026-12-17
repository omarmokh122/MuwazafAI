import { requireCandidateArea } from '@/lib/auth/account'

// Job-seeker tools: company accounts are sent to their hiring dashboard.
export default async function CandidateAreaLayout({ children }: { children: React.ReactNode }) {
  await requireCandidateArea()
  return children
}
