import type { Metadata } from 'next'
import { IBM_Plex_Sans_Arabic, Inter, Space_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceMono = Space_Mono({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-space-mono' })
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
})

const LANG_BOOT_SCRIPT = `try{var l=window.localStorage.getItem('muwaazaf_lang');if(l==='ar'){document.documentElement.lang='ar';document.documentElement.dir='rtl';}}catch(e){}`

export const metadata: Metadata = {
  title: 'Muwaazaf | Autonomous AI Career Agent',
  description: 'An autonomous AI career agent for Lebanon\'s lost generation of graduates. Hunt, diagnose, train, and apply with visible reasoning.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${spaceMono.variable} ${arabic.variable} font-sans min-h-screen bg-el-white text-el-black antialiased tracking-[0.01em]`}>
        <script id="muwaazaf-lang" dangerouslySetInnerHTML={{ __html: LANG_BOOT_SCRIPT }} />
        {children}
        <Toaster />
      </body>
    </html>
  )
}
