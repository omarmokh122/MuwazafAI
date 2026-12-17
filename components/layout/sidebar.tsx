'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Briefcase,
  Building2,
  CreditCard,
  ClipboardList,
  FileSearch,
  FolderOpen,
  LayoutDashboard,
  LineChart,
  ListTodo,
  LogOut,
  PlayCircle,
  Scale,
  ShieldCheck,
  Target,
  UserRound,
  Video,
  Workflow,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/ui/logo'
import { signOutEverywhere } from '@/lib/client/auth'
import { useI18n } from '@/components/providers/language-provider'
import { useAdminStatus } from '@/components/providers/admin-status'
import type { Dictionary } from '@/lib/i18n/dictionary'

type NavLabelKey = keyof Pick<
  Dictionary['nav'],
  | 'dashboard'
  | 'studio'
  | 'tracker'
  | 'scout'
  | 'jobs'
  | 'company'
  | 'companyHome'
  | 'companyInterviewer'
  | 'billing'
  | 'skillsets'
  | 'interviewPrep'
  | 'interviewAvatar'
  | 'interviews'
  | 'application'
  | 'resources'
  | 'laborRights'
  | 'benchmark'
  | 'profile'
  | 'admin'
>

type GroupKey = keyof Dictionary['nav']['groups']

type NavItem = {
  key: NavLabelKey
  href: string
  icon: typeof LayoutDashboard
  badge?: boolean
  /** Only highlight on this exact path (for parents of other nav items). */
  exact?: boolean
}

const NAV_GROUPS: Array<{ key: GroupKey; items: NavItem[] }> = [
  {
    key: 'workspace',
    items: [
      { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
      { key: 'studio', href: '/studio', icon: Workflow, badge: true },
    ],
  },
  {
    key: 'search',
    items: [
      { key: 'jobs', href: '/jobs', icon: Briefcase, badge: true },
      { key: 'tracker', href: '/tracker', icon: ListTodo },
      { key: 'scout', href: '/scout', icon: FileSearch },
      { key: 'skillsets', href: '/skillsets', icon: PlayCircle },
    ],
  },
  {
    key: 'prepare',
    items: [
      { key: 'interviewAvatar', href: '/interview-avatar', icon: Video, badge: true },
      { key: 'interviews', href: '/interviews', icon: ClipboardList },
      { key: 'interviewPrep', href: '/interview-prep', icon: Target },
      { key: 'application', href: '/application', icon: Briefcase },
      { key: 'resources', href: '/resources', icon: FolderOpen },
    ],
  },
  {
    key: 'rights',
    items: [
      { key: 'laborRights', href: '/rights', icon: Scale },
      { key: 'benchmark', href: '/benchmark', icon: LineChart },
    ],
  },
]

// Company accounts see the hiring side of the marketplace only.
const COMPANY_NAV_GROUPS: Array<{ key: GroupKey; items: NavItem[] }> = [
  {
    key: 'hiring',
    items: [
      { key: 'companyHome', href: '/company', icon: Building2, exact: true },
      { key: 'companyInterviewer', href: '/company/interviewer', icon: Video, badge: true },
      { key: 'jobs', href: '/jobs', icon: Briefcase },
    ],
  },
  {
    key: 'workspace',
    items: [{ key: 'studio', href: '/studio', icon: Workflow, badge: true }],
  },
]

export function Sidebar({ isOpen, setIsOpen }: { isOpen?: boolean; setIsOpen?: (v: boolean) => void }) {
  const pathname = usePathname()
  const { t } = useI18n()
  const { isAdmin, account } = useAdminStatus()
  const isCompany = account?.accountType === 'company'
  const homeHref = isCompany ? '/company' : '/dashboard'

  const groups = (isCompany ? COMPANY_NAV_GROUPS : NAV_GROUPS)
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.key !== 'studio' || isAdmin),
    }))
    .filter((group) => group.items.length > 0)

  const handleLogout = async () => {
    await signOutEverywhere()
  }

  const isActive = (href: string, exact = false) =>
    pathname === href || (!exact && pathname.startsWith(`${href}/`))

  return (
    <>
      {isOpen && setIsOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div
        className={cn(
          'fixed inset-y-0 start-0 z-50 flex h-screen w-64 flex-col bg-el-white text-el-black shadow-[rgba(0,0,0,0.06)_1px_0px_0px_0px] transition-transform duration-300 ease-in-out md:static md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between px-5 shadow-[rgba(0,0,0,0.06)_0px_1px_0px_0px]">
          <Link href={homeHref} className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-el-black/25">
            <div className="flex h-8 w-8 items-center justify-center shadow-el-inset-edge">
              <Logo />
            </div>
            <span className="text-[17px] font-medium tracking-tight text-el-black">Muwaazaf</span>
          </Link>
          {setIsOpen && (
            <Button variant="ghost" size="icon" className="md:hidden -me-2" onClick={() => setIsOpen(false)} aria-label="Close menu">
              <X className="h-5 w-5 text-el-dark-gray" />
            </Button>
          )}
        </div>

        <nav aria-label="Primary" className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-2 pt-4">
          {groups.map((group, groupIndex) => (
            <div key={group.key} className={cn(groupIndex > 0 && 'mt-5')}>
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-el-warm-gray/80">
                {t.nav.groups[group.key]}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href, item.exact)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsOpen && setIsOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13.5px] font-medium transition-colors',
                        active
                          ? 'bg-el-black text-white shadow-el-card'
                          : 'text-el-dark-gray hover:bg-el-near-white hover:text-el-black'
                      )}
                    >
                      <item.icon
                        className={cn(
                          'h-[18px] w-[18px] flex-shrink-0',
                          active ? 'text-white' : 'text-el-warm-gray group-hover:text-el-black'
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{t.nav[item.key]}</span>
                      {item.badge && (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide',
                            active ? 'bg-white/15 text-white' : 'bg-[#e9f6ef] text-[#1d6b45]'
                          )}
                        >
                          {t.nav.newBadge}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-0.5 px-3 pb-2">
          {isAdmin ? (
            <Link
              href="/admin"
              onClick={() => setIsOpen && setIsOpen(false)}
              className="group flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13.5px] font-medium text-el-dark-gray transition-colors hover:bg-el-near-white hover:text-el-black"
            >
              <ShieldCheck
                className="h-[18px] w-[18px] flex-shrink-0 text-el-warm-gray group-hover:text-el-black"
                aria-hidden="true"
              />
              {t.nav.admin}
            </Link>
          ) : null}
          {account ? (
            <Link
              href="/billing"
              onClick={() => setIsOpen && setIsOpen(false)}
              aria-current={pathname === '/billing' ? 'page' : undefined}
              className={cn(
                'group flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13.5px] font-medium transition-colors',
                pathname === '/billing'
                  ? 'bg-el-black text-white shadow-el-card'
                  : 'text-el-dark-gray hover:bg-el-near-white hover:text-el-black'
              )}
            >
              <CreditCard
                className={cn(
                  'h-[18px] w-[18px] flex-shrink-0',
                  pathname === '/billing' ? 'text-white' : 'text-el-warm-gray group-hover:text-el-black'
                )}
                aria-hidden="true"
              />
              <span className="flex-1 truncate">{t.nav.billing}</span>
              {account.trialDaysLeft ? (
                <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-600/15">
                  {account.trialDaysLeft}d
                </span>
              ) : account.planName ? (
                <span className="text-[11px] text-el-warm-gray">{account.planName}</span>
              ) : null}
            </Link>
          ) : null}
          {!isCompany ? (
          <Link
            href="/profile"
            onClick={() => setIsOpen && setIsOpen(false)}
            aria-current={pathname === '/profile' ? 'page' : undefined}
            className={cn(
              'group flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13.5px] font-medium transition-colors',
              pathname === '/profile'
                ? 'bg-el-black text-white shadow-el-card'
                : 'text-el-dark-gray hover:bg-el-near-white hover:text-el-black'
            )}
          >
            <UserRound
              className={cn(
                'h-[18px] w-[18px] flex-shrink-0',
                pathname === '/profile' ? 'text-white' : 'text-el-warm-gray group-hover:text-el-black'
              )}
              aria-hidden="true"
            />
            {t.nav.profile}
          </Link>
          ) : null}
        </div>

        <div className="p-3 shadow-[rgba(0,0,0,0.06)_0px_-1px_0px_0px]">
          <Button
            variant="ghost"
            className="w-full justify-start rounded-[8px] text-[13.5px] font-medium text-el-dark-gray hover:bg-el-near-white hover:text-el-black"
            onClick={handleLogout}
          >
            <LogOut className="me-3 h-[18px] w-[18px]" aria-hidden="true" />
            {t.nav.signOut}
          </Button>
        </div>
      </div>
    </>
  )
}
