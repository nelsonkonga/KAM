import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAiken, parseGift, parseCsv, textToPack } from './convert.js'
import { renderMarkdown } from './markdown.js'
import { validatePack } from './validatePack.js'

test('aiken devient un pack valide', () => {
  const text = `Combien font 2 + 2 ?\nA. 3\nB. 4\nANSWER: B\n`
  const pack = textToPack('demo.aiken', text, 'demo-aiken')
  assert.equal(validatePack(pack).ok, true)
  assert.equal(parseAiken(text)[0].reponses[0], 1)
})

test('gift vrai/faux et qcm', () => {
  const items = parseGift('::t:: SNMP {T}\n\nQ {=oui ~non}')
  assert.equal(items[0].type, 'vrai_faux')
  assert.equal(items[1].reponses[0], 0)
})

test('csv cartes', () => {
  const items = parseCsv('recto,verso\nMIB,base')
  assert.equal(items[0].type, 'flashcard')
})

test('katex dans le markdown', () => {
  const html = renderMarkdown('Formule $a^2$')
  assert.ok(html.includes('katex') || html.includes('tex'))
})
