import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import arabicStyles from 'bootstrap/dist/css/bootstrap.rtl.min.css?url'
import englishStyles from 'bootstrap/dist/css/bootstrap.min.css?url'
import { messages, type Locale, type MessageKey } from './messages'
import { LanguageContext } from './languageContext'

function readLocale(): Locale {
  return window.localStorage.getItem('career-bridge-locale') === 'en' ? 'en' : 'ar'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(readLocale)
  const direction: 'rtl' | 'ltr' = locale === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = direction
    document.title = messages[locale].pageTitle
    window.localStorage.setItem('career-bridge-locale', locale)

    let stylesheet = document.getElementById('bootstrap-direction') as HTMLLinkElement | null
    if (!stylesheet) {
      stylesheet = document.createElement('link')
      stylesheet.id = 'bootstrap-direction'
      stylesheet.rel = 'stylesheet'
      document.head.append(stylesheet)
    }
    stylesheet.href = locale === 'ar' ? arabicStyles : englishStyles
  }, [direction, locale])

  const toggleLocale = useCallback(() => setLocale((current) => current === 'ar' ? 'en' : 'ar'), [])
  const t = useCallback((key: MessageKey, vars?: Record<string, string | number>) => {
    let text: string = messages[locale][key]
    if (vars) {
      for (const [varKey, varValue] of Object.entries(vars)) {
        text = text.replaceAll(`{${varKey}}`, String(varValue))
      }
    }
    return text
  }, [locale])
  const value = useMemo(() => ({ locale, direction, setLocale, toggleLocale, t }), [direction, locale, t, toggleLocale])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
