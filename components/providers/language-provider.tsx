'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { dictionaries, type Dictionary, type Lang } from '@/lib/i18n/dictionary'

const STORAGE_KEY = 'muwaazaf_lang'
const EVENT = 'muwaazaf:lang'

function readLang(): Lang {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'ar' || stored === 'en') return stored
  } catch {
    // localStorage can be unavailable in private modes; fall back to English.
  }
  return 'en'
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

function applyDocumentLang(lang: Lang) {
  const root = document.documentElement
  root.lang = lang
  root.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

type LanguageContextValue = {
  lang: Lang
  dir: 'ltr' | 'rtl'
  t: Dictionary
  setLang: (lang: Lang) => void
  toggle: () => void
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => 'en' as Lang)

  const setLang = useCallback((next: Lang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Persisting the preference is best-effort.
    }
    document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; samesite=lax`
    applyDocumentLang(next)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  const toggle = useCallback(() => {
    const current = readLang()
    setLang(current === 'ar' ? 'en' : 'ar')
  }, [setLang])

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      t: dictionaries[lang],
      setLang,
      toggle,
    }),
    [lang, setLang, toggle]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useI18n(): LanguageContextValue {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useI18n must be used inside a LanguageProvider')
  return value
}
