import { useEffect, useState } from 'react'
import { en } from './locales/en.js'
import { fr } from './locales/fr.js'
import { boardsEn } from './locales/boards-en.js'
import { boardsFr } from './locales/boards-fr.js'
import { restEn } from './locales/rest-en.js'
import { restFr } from './locales/rest-fr.js'
import { lastEn } from './locales/last-en.js'
import { lastFr } from './locales/last-fr.js'

const catalogs = { fr: { ...fr, ...boardsFr, ...restFr, ...lastFr }, en: { ...en, ...boardsEn, ...restEn, ...lastEn } }
const listeners = new Set()

function initialLanguage() {
  const saved = localStorage.getItem('kam-lang')
  if (saved === 'fr' || saved === 'en') return saved
  const browser = (navigator.language || '').toLowerCase()
  return browser.startsWith('en') ? 'en' : 'fr'
}

let lang = initialLanguage()
document.documentElement.lang = lang

export function language() {
  return lang
}

export function setLanguage(next) {
  if (next !== 'fr' && next !== 'en' || next === lang) return
  lang = next
  localStorage.setItem('kam-lang', next)
  document.documentElement.lang = next
  document.title = t('app.title')
  listeners.forEach((fn) => fn())
}

export function t(key, vars) {
  const value = catalogs[lang][key] ?? catalogs.fr[key] ?? key
  if (!vars) return value
  return value.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? ''))
}

export function errorText(code) {
  const key = `error.${code || 'ERREUR'}`
  const value = t(key)
  return value === key ? t('error.ERREUR') : value
}

export function reasonText(reason) {
  const key = `field.reason.${reason || 'invalid'}`
  const value = t(key)
  return value === key ? t('field.reason.invalid') : value
}

export function kindText(value) {
  if (value === null || value === undefined || value === '') return ''
  const key = `kind.${value}`
  const text = t(key)
  return text === key ? String(value) : text
}

export function eventText(value) {
  const key = `event.${value}`
  const text = t(key)
  return text === key ? String(value) : text
}

if (typeof document !== 'undefined') document.title = t('app.title')

export function useI18n() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const listener = () => setTick((n) => n + 1)
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, [])
  return { t, lang: language(), setLanguage }
}
