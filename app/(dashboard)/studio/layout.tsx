import { redirect } from 'next/navigation'
import { getAdminState } from '@/lib/auth/admin'

export const dynamic = 'force-dynamic'

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const state = await getAdminState()
  if (!state.isAdmin) redirect('/dashboard')
  return children
}
