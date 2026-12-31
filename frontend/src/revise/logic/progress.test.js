import test from 'node:test'
import assert from 'node:assert/strict'
import { masteryPercent, masteryRatio, seenCount } from './progress.js'

test('une carte non vue compte 0 dans la maîtrise', () => {
  const items = [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }]
  const events = [
    { item_id: '1', result: 'good' },
    { item_id: '2', result: 'again' },
  ]
  assert.equal(masteryRatio(items, events), 0.25)
  assert.equal(masteryPercent(items, events), 25)
  assert.equal(seenCount(events, items), 2)
})

test('la maîtrise globale est la moyenne pondérée des matières', () => {
  const items = [
    { id: '1', theme: 'a' },
    { id: '2', theme: 'a' },
    { id: '3', theme: 'b' },
    { id: '4', theme: 'b' },
  ]
  const events = [{ item_id: '1', result: 'correct' }, { item_id: '3', result: 'easy' }, { item_id: '4', result: 'hard' }]
  const a = masteryRatio(items.filter((item) => item.theme === 'a'), events)
  const b = masteryRatio(items.filter((item) => item.theme === 'b'), events)
  assert.equal(a, 0.5)
  assert.equal(b, 1)
  assert.equal(masteryRatio(items, events), (a * 2 + b * 2) / 4)
})
