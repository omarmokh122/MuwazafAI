'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Activity,
  ArrowLeft,
  Bot,
  Building2,
  CreditCard,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Users,
  Video,
  Workflow,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/ui/logo'
import { signOutEverywhere } from '@/lib/client/auth'

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/companies', label: 'Companies', icon: Building2 },
  { href: '/admin/billing', label: 'Plans', icon: CreditCard },
  { href: '/admin/interviewers', label: 'Interviewers', icon: Video },
  { href: '/admin/interviews', label: 'Interviews', icon: ClipboardList },
  { href: '/admin/agents', label: 'Agents', icon: Bot },
  { href: '/admin/logs', label: 'Activity', icon: Activity },
  { href: '/studio', label: 'Agent Studio', icon: Workflow },
]

export function AdminShell({
  children,
  email,
}: {
  children: React.ReactNode
  email?: string
}) {
  const pathname = usePathname()

  return (
    <div className="flex min-h-screen bg-[#f4f4f3]">
      <aside className="sticky top-0 hidden h-screen w-64 flex-col bg-[#0b0b0c] text-white md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white">
            <Logo />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold tracking-tight">Muwaazaf Admin</p>
            <p className="truncate text-[11px] text-white/45">Control room</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin">
          {NAV.map((item) => {
            const active = item.href === '/admin'
              ? pathname === '/admin'
              : pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                  active
                    ? 'bg-white text-[#0b0b0c]'
                    : 'text-white/65 hover:bg-white/10 hover:text-white'
                )}
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-white/65 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to app
          </Link>
          <Button
            variant="ghost"
            onClick={signOutEverywhere}
            className="w-full justify-start rounded-lg px-3 text-[13px] font-medium text-white/65 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="me-3 h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-black/[0.06] bg-white px-4 md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <span className="text-[14px] font-semibold">Muwaazaf Admin</span>
          </div>
          <nav
            className="flex max-w-full items-center gap-1 overflow-x-auto md:hidden"
            aria-label="Admin mobile"
          >
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-[12px] font-medium',
                  pathname === item.href ? 'bg-[#0b0b0c] text-white' : 'text-el-dark-gray'
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-3">
            <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 sm:inline">
              Admin session
            </span>
            <span className="truncate text-[12px] text-el-warm-gray">{email || 'Administrator'}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  )
}
