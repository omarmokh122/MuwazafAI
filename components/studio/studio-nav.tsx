'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Workflow, Network, History } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  { name: 'Workflows', href: '/studio', icon: Workflow },
  { name: 'Notes board', href: '/studio/notes', icon: Network },
  { name: 'Runs', href: '/studio/runs', icon: History },
]

export function StudioNav() {
  const pathname = usePathname()

  return (
    <div className="flex items-center gap-1 rounded-[8px] bg-el-white p-1 shadow-el-inset-edge w-fit">
      {TABS.map((tab) => {
        const isActive = pathname === tab.href
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              'flex items-center gap-2 rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors',
              isActive
                ? 'bg-el-black text-white'
                : 'text-el-dark-gray hover:bg-el-near-white hover:text-el-black'
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.name}
          </Link>
        )
      })}
    </div>
  )
}
