'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Bell, Languages, LogOut, Menu, Search, ShieldCheck } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useRouter } from 'next/navigation'
import { useUserProfile } from '@/lib/store/user-profile'
import { signOutEverywhere } from '@/lib/client/auth'
import { useI18n } from '@/components/providers/language-provider'
import { useAdminStatus } from '@/components/providers/admin-status'
import { dictionaries, type Dictionary } from '@/lib/i18n/dictionary'

type DestinationKey = keyof Pick<
  Dictionary['nav'],
  | 'dashboard'
  | 'studio'
  | 'tracker'
  | 'scout'
  | 'jobs'
  | 'company'
  | 'skillsets'
  | 'interviewPrep'
  | 'interviewAvatar'
  | 'interviews'
  | 'application'
  | 'resources'
  | 'laborRights'
  | 'benchmark'
  | 'profile'
>

const COMPANY_DESTINATIONS = new Set<DestinationKey>(['company', 'jobs'])
const CANDIDATE_DESTINATIONS = new Set<DestinationKey>([
  'dashboard',
  'jobs',
  'tracker',
  'scout',
  'interviewAvatar',
  'interviews',
  'interviewPrep',
  'skillsets',
  'application',
  'laborRights',
  'benchmark',
  'resources',
  'profile',
])

const DESTINATIONS: Array<{ key: DestinationKey; href: string }> = [
  { key: 'dashboard', href: '/dashboard' },
  { key: 'company', href: '/company' },
  { key: 'jobs', href: '/jobs' },
  { key: 'tracker', href: '/tracker' },
  { key: 'scout', href: '/scout' },
  { key: 'interviewAvatar', href: '/interview-avatar' },
  { key: 'interviews', href: '/interviews' },
  { key: 'interviewPrep', href: '/interview-prep' },
  { key: 'skillsets', href: '/skillsets' },
  { key: 'application', href: '/application' },
  { key: 'laborRights', href: '/rights' },
  { key: 'benchmark', href: '/benchmark' },
  { key: 'resources', href: '/resources' },
  { key: 'studio', href: '/studio' },
  { key: 'profile', href: '/profile' },
]

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const router = useRouter()
  const { fullName, email, initials } = useUserProfile()
  const { t, lang, toggle } = useI18n()
  const { isAdmin, account } = useAdminStatus()
  const [query, setQuery] = useState('')
  const [searchHint, setSearchHint] = useState('')

  const displayName = fullName || (email ? email.split('@')[0] : 'Signed in')
  const displayEmail = email || 'Signed in'
  const avatarInitial = initials()

  const handleLogout = async () => {
    await signOutEverywhere()
  }

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    const needle = query.trim().toLowerCase()
    if (!needle) return
    // Each account type only searches its own side of the platform.
    const audience = account?.accountType === 'company' ? COMPANY_DESTINATIONS : CANDIDATE_DESTINATIONS
    const destinations = DESTINATIONS.filter((item) => isAdmin || audience.has(item.key))
    const match = destinations.find((item) => {
      const labels = [dictionaries.en.nav[item.key], dictionaries.ar.nav[item.key]]
      return labels.some((label) => label.toLowerCase().includes(needle))
    })
    if (match) {
      router.push(match.href)
      setQuery('')
      setSearchHint('')
    } else {
      setSearchHint(t.header.noResults)
    }
  }

  return (
    <header
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="sticky top-0 z-10 flex h-16 items-center justify-between bg-el-white px-4 shadow-[rgba(0,0,0,0.06)_0px_1px_0px_0px] md:px-6"
    >
      <div className="flex max-w-md flex-1 items-center gap-3">
        {onMenuClick && (
          <Button variant="ghost" size="icon" className="md:hidden -ms-2" onClick={onMenuClick} aria-label={t.header.openMenu}>
            <Menu className="h-5 w-5 text-el-black" />
          </Button>
        )}
        <form onSubmit={handleSearch} role="search" className="relative flex-1">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label={t.header.searchLabel}
            placeholder={t.header.searchPlaceholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              if (searchHint) setSearchHint('')
            }}
            className="h-10 w-full rounded-[12px] border-none bg-el-white ps-9 pe-3 text-[14px] text-el-black shadow-el-inset-dark focus-visible:ring-1 focus-visible:ring-el-black/25"
          />
          {searchHint && (
            <p className="absolute start-3 top-[42px] rounded-md bg-el-white px-2 py-1 text-[11px] text-el-warm-gray shadow-el-outline-ring">
              {searchHint}
            </p>
          )}
        </form>
      </div>

      <div className="ms-3 flex items-center gap-1.5 md:gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggle}
          aria-label={t.header.language}
          className="h-9 gap-1.5 rounded-full px-3 text-[12px] font-medium text-el-dark-gray hover:bg-el-near-white hover:text-el-black"
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          <span>{t.header.languageShort}</span>
        </Button>

        {isAdmin ? (
          <Button asChild variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:bg-el-near-white">
            <Link href="/admin" aria-label={t.nav.admin}>
              <ShieldCheck className="h-5 w-5" />
            </Link>
          </Button>
        ) : null}

        <Button variant="ghost" size="icon" className="relative rounded-full text-muted-foreground hover:bg-el-near-white" aria-label={t.header.notifications}>
          <Bell className="h-5 w-5" />
          <span className="absolute end-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-destructive" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-slate-900 text-sm font-semibold text-white">
                  {avatarInitial}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{displayName}</p>
                <p className="text-xs leading-none text-muted-foreground">{displayEmail}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/profile')} className="cursor-pointer">
              {t.header.profileSettings}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer text-destructive" onClick={handleLogout}>
              <LogOut className="me-2 h-4 w-4" />
              {t.header.logout}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
