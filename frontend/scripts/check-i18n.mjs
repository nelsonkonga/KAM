import fs from 'node:fs'
import path from 'node:path'
import { en as enBase } from '../src/locales/en.js'
import { fr as frBase } from '../src/locales/fr.js'
import { boardsEn } from '../src/locales/boards-en.js'
import { boardsFr } from '../src/locales/boards-fr.js'
import { restEn } from '../src/locales/rest-en.js'
import { restFr } from '../src/locales/rest-fr.js'
import { lastEn } from '../src/locales/last-en.js'
import { lastFr } from '../src/locales/last-fr.js'

const fr = { ...frBase, ...boardsFr, ...restFr, ...lastFr }
const en = { ...enBase, ...boardsEn, ...restEn, ...lastEn }

const frKeys = Object.keys(fr).sort()
const enKeys = Object.keys(en).sort()
const problems = []

if (frKeys.join('\n') !== enKeys.join('\n')) {
  const missingEn = frKeys.filter((key) => !(key in en))
  const missingFr = enKeys.filter((key) => !(key in fr))
  problems.push(`missing in en: ${missingEn.join(', ')}`)
  problems.push(`missing in fr: ${missingFr.join(', ')}`)
}

for (const [key, value] of Object.entries(fr)) {
  if (typeof value !== 'string' || value.trim() === '') problems.push(`empty fr ${key}`)
}
for (const [key, value] of Object.entries(en)) {
  if (typeof value !== 'string' || value.trim() === '') problems.push(`empty en ${key}`)
}

const codes = [
  'AUTH_REQUIRED', 'AUTH_INVALID', 'EMAIL_NOT_VERIFIED', 'RATE_LIMITED', 'DROITS',
  'PARTICIPANTS_INVALIDES', 'FORME', 'DELAI', 'COURS', 'QUOTA', 'CONFLIT', 'VALIDATION',
  'NOT_FOUND', 'ARCHIVED', 'ACCESS_EXPIRED', 'HORS_DELAI', 'SUJET_INTERDIT', 'NOT_RECORDED',
  'SMS_FORBIDDEN', 'SIGNATURE', 'CALCULATION_UNAVAILABLE', 'ERREUR', 'NETWORK',
]
for (const code of codes) {
  if (!fr[`error.${code}`] || !en[`error.${code}`]) problems.push(`error code ${code}`)
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return walk(full)
    return full.endsWith('.jsx') ? [full] : []
  })
}

const root = path.resolve(import.meta.dirname, '../src')
for (const file of walk(root)) {
  const text = fs.readFileSync(file, 'utf8')
  for (const match of text.matchAll(/>([^\n<{]*[A-Za-zÀ-ÿ][^\n<{]*)</g)) {
    const value = match[1].trim()
    if (value) problems.push(`${path.relative(root, file)}: ${value}`)
  }
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`i18n ok ${frKeys.length} keys`)
