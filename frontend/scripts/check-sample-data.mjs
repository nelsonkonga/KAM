import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../src')
const banned = ['Kouamou', 'Atangana', 'Bengono', 'Kamga', '38/52', '52 membres', '52 members']
const problems = []

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'locales' ? [] : walk(full)
    return /\.(jsx|js)$/.test(entry.name) && !entry.name.endsWith('.test.js') ? [full] : []
  })
}

for (const file of walk(root)) {
  const text = fs.readFileSync(file, 'utf8')
  for (const word of banned) {
    if (text.includes(word)) problems.push(`${path.relative(root, file)}: ${word}`)
  }
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('sample data guard ok')
