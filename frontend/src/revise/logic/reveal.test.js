import test from 'node:test'
import assert from 'node:assert/strict'
import { seededRng } from './draw.js'
import {
  copyReport,
  expectedIds,
  gradeReveal,
  hasAttempt,
  prepareItem,
  prepareQueue,
  secondsFor,
} from './reveal.js'

const item = {
  id: 'q1',
  type: 'qcm',
  difficulte: 2,
  enonce: 'Port Grafana ?',
  choix: ['3000', '9090', '9100', '9182'],
  reponses: [0],
}

test('le minuteur suit la difficulté', () => {
  assert.equal(secondsFor({ difficulte: 1 }), 30)
  assert.equal(secondsFor({ difficulte: 5 }), 30)
  assert.equal(secondsFor({}), 30)
})

test('le mélange conserve les identifiants d origine', () => {
  const prepared = prepareItem(item, seededRng(7))
  assert.deepEqual([...prepared.choixIds].sort(), ['0', '1', '2', '3'])
  assert.equal(prepared.choixOrigine[0], '3000')
  const shown = prepared.choixIds.indexOf('0')
  assert.equal(prepared.choix[shown], '3000')
  assert.deepEqual(prepared.reponses, [0])
})

test('la file mélange questions et choix', () => {
  const queue = prepareQueue([item, { ...item, id: 'q2' }, { ...item, id: 'q3' }], seededRng(11))
  assert.equal(queue.length, 3)
  assert.ok(queue.every((row) => row.choixIds.length === 4))
})

test('révéler trop tôt exige une réponse ou une estimation', () => {
  assert.equal(hasAttempt([], ''), false)
  assert.equal(hasAttempt(['0'], ''), true)
  assert.equal(hasAttempt([], '3000'), true)
})

test('la correction utilise les identifiants d origine', () => {
  assert.equal(gradeReveal(item, ['0']).correct, true)
  assert.equal(gradeReveal(item, ['2']).correct, false)
  assert.equal(gradeReveal(item, []).status, 'blank')
  const multi = { ...item, reponses: [1, 3] }
  assert.equal(gradeReveal(multi, ['3', '1']).correct, true)
  assert.equal(gradeReveal(multi, ['1']).correct, false)
  assert.deepEqual(expectedIds(multi), ['1', '3'])
})

test('le bilan copiable liste score, erreurs et commentaires', () => {
  const text = copyReport({
    score: 1,
    total: 2,
    durationSeconds: 75,
    theme: 'Grafana',
    rows: [
      { item, given: ['0'], correct: true },
      { item: { ...item, id: 'q2', enonce: 'Rôle ?' }, given: ['1'], correct: false, comment: 'revoir Loki' },
    ],
    comments: ['revoir Loki'],
    generalComment: 'série courte',
  })
  assert.match(text, /Score : 1\/2/)
  assert.match(text, /Temps : 1:15/)
  assert.match(text, /Thème : Grafana/)
  assert.match(text, /Votre réponse : 9090/)
  assert.match(text, /Réponse attendue : 3000/)
  assert.match(text, /série courte/)
})
