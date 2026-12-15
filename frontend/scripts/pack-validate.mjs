import fs from 'node:fs'
import path from 'node:path'
import { textToPack } from '../src/revise/logic/convert.js'
import { validatePack } from '../src/revise/logic/validatePack.js'

const file = process.argv[2]
if (!file) {
  console.error('usage: npm run pack:validate -- <fichier.kam.json|aiken|gift|md|csv>')
  process.exit(2)
}
const resolved = path.resolve(file)
const raw = fs.readFileSync(resolved, 'utf8')
const pack = resolved.endsWith('.json') ? JSON.parse(raw) : textToPack(path.basename(resolved), raw)
const report = validatePack(pack)
for (const issue of report.issues) {
  console.log(`${issue.severity}\t${issue.path}\t${issue.message}`)
}
if (!report.ok) process.exit(1)
console.log(`ok ${report.stats.items} items`)
