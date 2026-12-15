import fs from 'node:fs'
import path from 'node:path'
import { validatePack } from '../src/revise/logic/validatePack.js'

const file = process.argv[2]
if (!file) {
  console.error('usage: npm run pack:validate -- <fichier.kam.json>')
  process.exit(2)
}
const pack = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'))
const report = validatePack(pack)
for (const issue of report.issues) {
  console.log(`${issue.severity}\t${issue.path}\t${issue.message}`)
}
if (!report.ok) process.exit(1)
console.log(`ok ${report.stats.items} items`)
