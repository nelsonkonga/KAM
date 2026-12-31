import test from 'node:test'
import assert from 'node:assert/strict'
import { collapseInbox, rewriteInboxText } from './inboxView.js'

const t = (key, vars) => `${key}:${vars?.n || ''}:${vars?.subject || ''}`

test('les échecs d envoi restent hors de l inbox étudiant', () => {
  const rows = [
    { id: 3, title: 'E-mail non remis', body: 'a', type: 'email_failed', read: false },
    { id: 1, title: 'Réunion', body: 'ok', type: 'meeting', read: false },
  ]
  const visible = collapseInbox(rows, t)
  assert.equal(visible.length, 1)
  assert.equal(visible[0].id, 1)
})

test('un rappel au vouvoiement est réécrit au tutoiement', () => {
  assert.equal(rewriteInboxText('Vous avez 20 carte(s) due(s) pour Auth0.', t), 'inbox.dueMany:20:Auth0')
  assert.equal(rewriteInboxText('Vous avez 1 carte due pour SNMP.', t), 'inbox.dueOne::SNMP')
})
