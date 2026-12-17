'use client'

import { createContext, useContext } from 'react'

export type AccountSummary = {
  accountType: 'candidate' | 'company'
  planName?: string
  trialDaysLeft?: number | null
  planExpired?: boolean
}

type AdminStatus = {
  isAdmin: boolean
  email?: string
  account?: AccountSummary
}

const AdminStatusContext = createContext<AdminStatus>({ isAdmin: false })

export function AdminStatusProvider({
  value,
  children,
}: {
  value: AdminStatus
  children: React.ReactNode
}) {
  return <AdminStatusContext.Provider value={value}>{children}</AdminStatusContext.Provider>
}

export function useAdminStatus(): AdminStatus {
  return useContext(AdminStatusContext)
}
