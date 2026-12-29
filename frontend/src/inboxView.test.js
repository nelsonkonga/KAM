import test from 'node:test'
import assert from 'node:assert/strict'
import { collapseInbox } from './inboxView.js'

test('plusieurs bounces deviennent une seule alerte', () => {
  const t = (key, vars) => `${key}:${vars?.n || ''}`
  const rows = [
    { id: 3, title: 'E-mail non remis', body: 'a', type: 'email_failed', read: false },
    { id: 2, title: 'E-mail non remis', body: 'b', type: 'email_failed', read: false },
    { id: 1, title: 'Réunion', body: 'ok', type: 'meeting', read: false },
  ]
  const visible = collapseInbox(rows, t)
  assert.equal(visible.length, 2)
  assert.deepEqual(visible[0].ids, [3, 2])
  assert.equal(visible[0].read, false)
  assert.equal(visible[0].body, 'inbox.bounceMany:2')
  assert.equal(visible[1].id, 1)
})
