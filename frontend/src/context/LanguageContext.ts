import { createContext, useContext } from 'react'
import { french } from '../components/portfolio/french.js'

export type Language = 'en' | 'fr'
const STORAGE_KEY = 'tiahm-language'
const frenchByText: Record<string, string> = french

export const LanguageContext = createContext<Language>('en')

export function readLanguage(): Language {
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === 'fr') return 'fr'
  } catch {
    // English is also the fallback when storage is unavailable.
  }
  return 'en'
}

export function applyLanguage(language: Language) {
  document.documentElement.lang = language
  try {
    window.localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // The switch still works for the current visit.
  }
}

export function translator(language: Language) {
  return (text: string) => language === 'fr' && Object.hasOwn(frenchByText, text)
    ? frenchByText[text]
    : text
}

export function useLanguage() {
  const language = useContext(LanguageContext)
  return { language, t: translator(language) }
}
