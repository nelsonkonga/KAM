import { language } from './i18n.js'

function partsOf(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const bag = {}
  for (const part of fmt.formatToParts(date)) bag[part.type] = part.value
  return bag
}

function zonedMidnight(year, month, day, timeZone) {
  const guess = new Date(Date.UTC(year, month - 1, day, 0, 0, 0))
  const parts = partsOf(guess, timeZone)
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  )
  return new Date(guess.getTime() - (asUtc - guess.getTime()))
}

export function formatWhen(iso, timeZone) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(language() === 'en' ? 'en-GB' : 'fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: timeZone || 'Africa/Douala',
  }).format(date)
}

export const SESSION_EXAM_DAY = '2027-01-15'

export function examDaysLeft(timeZone = 'Africa/Douala', day = SESSION_EXAM_DAY) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const start = Date.parse(`${today}T00:00:00Z`)
  const exam = Date.parse(`${day}T00:00:00Z`)
  if (Number.isNaN(start) || Number.isNaN(exam)) return null
  return Math.round((exam - start) / 86400000)
}

export function examBadge(t, timeZone = 'Africa/Douala') {
  const days = examDaysLeft(timeZone)
  if (days == null) return t('exam.unknown')
  if (days < 0) return t('exam.passed')
  if (days === 0) return t('exam.today')
  if (days === 1) return t('exam.inDay')
  return t('exam.inDays', { n: String(days) })
}

export function examDateLabel(t, timeZone = 'Africa/Douala') {
  const days = examDaysLeft(timeZone)
  if (days != null && days < 0) return t('exam.passed')
  return new Intl.DateTimeFormat(language() === 'en' ? 'en-GB' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(new Date(`${SESSION_EXAM_DAY}T12:00:00Z`))
}

export function syncLabel(t, at) {
  if (!at) return t('sync.never')
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60000))
  if (minutes < 1) return t('sync.justNow')
  if (minutes < 60) return t('sync.minutes', { n: String(minutes) })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('sync.hours', { n: String(hours) })
  return t('sync.days', { n: String(Math.round(hours / 24)) })
}

export function weekdayName(dayOfWeek) {
  const monday = Date.UTC(2026, 11, 7, 12)
  const date = new Date(monday + (Number(dayOfWeek) - 1) * 86400000)
  return new Intl.DateTimeFormat(language() === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', timeZone: 'UTC' }).format(date)
}

export function weekdayIndex(iso, timeZone) {
  const name = partsOf(new Date(iso), timeZone || 'UTC').weekday
  return { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[name] || 1
}

export function blockClock(block) {
  const minutes = Number(block) * 15
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

export function weekQuery(anchorIso, timeZone) {
  const zone = timeZone || 'UTC'
  const parts = partsOf(new Date(anchorIso), zone)
  const offset = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[parts.weekday] || 0
  const monday = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) - offset))
  const start = zonedMidnight(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate(), zone)
  const next = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + 7))
  const end = zonedMidnight(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), zone)
  return { from: start.toISOString(), to: end.toISOString(), start }
}

export function shiftDays(iso, days) {
  return new Date(new Date(iso).getTime() + days * 86400000).toISOString()
}

export function countdown(iso, t) {
  const ms = new Date(iso).getTime() - Date.now()
  if (Number.isNaN(ms) || ms <= 0) return t('home.started')
  const hours = Math.floor(ms / 3600000)
  const minutes = Math.floor((ms % 3600000) / 60000)
  return t('home.countdown', { hours, minutes })
}
