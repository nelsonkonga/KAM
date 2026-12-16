import test from 'node:test'
import assert from 'node:assert/strict'
import { validatePack } from './validatePack.js'
import { gradeItem, examScore, abstentionCost, normalizeText } from './grade.js'
import { drawByWeight, pickPractice, masteryByTheme, suggestedTheme, seededRng, missedResult } from './draw.js'
import { reviewCard, ratingFromAnswer } from './fsrs.js'

const pack = {
  format: 'kam-pack',
  schemaVersion: 1,
  matiere: { id: 'demo', titre: 'Démo', langue: 'fr' },
  themes: [{ id: 'a', titre: 'A', poids: 50, parent: null }, { id: 'b', titre: 'B', poids: 50, parent: null }],
  sources: [{ id: 's1', categorie: 'annale', titre: 'SN', ordre_officiel: ['q1'] }],
  formats_examen: [{ id: 'sn', titre: 'SN', questions: 2, minutes: 30, types: ['qcm'], tirage: 'poids' }],
  bareme: { bonne: 0.5, mauvaise: -1, absente: 0 },
  fiches: [],
  glossaire: [],
  items: [
    { id: 'q1', type: 'qcm', theme: 'a', source: 's1', enonce: 'Un ?', choix: ['1', '2', '3', '4'], reponses: [1], corrige: { statut: 'officiel' } },
    { id: 'q2', type: 'qcm', theme: 'b', enonce: 'Deux ?', choix: ['a', 'b'], reponses: [0], corrige: { statut: 'etabli', justification: 'cours' } },
  ],
}

test('pack valide', () => {
  const report = validatePack(pack)
  assert.equal(report.ok, true)
})

test('html interdit', () => {
  const bad = { ...pack, items: [{ ...pack.items[0], enonce: '<script>x</script>' }] }
  assert.equal(validatePack(bad).ok, false)
})

test('id dupliqué', () => {
  const bad = { ...pack, items: [pack.items[0], { ...pack.items[0], theme: 'b' }] }
  assert.equal(validatePack(bad).ok, false)
})

test('ouverte sans corrigé', () => {
  const bad = {
    ...pack,
    items: [{ id: 'o1', type: 'ouverte', theme: 'a', enonce: 'Pourquoi', reponse_modele: 'x', criteres: ['x'] }],
  }
  assert.equal(validatePack(bad).ok, false)
})

test('qcm et numérique', () => {
  assert.equal(gradeItem(pack.items[0], [1]).correct, true)
  assert.equal(gradeItem(pack.items[0], [0]).correct, false)
  const num = { type: 'numerique', valeur: 62, tolerance: 0 }
  assert.equal(gradeItem(num, '62').correct, true)
  assert.equal(gradeItem(num, '61').correct, false)
})

test('barème et abstention', () => {
  const results = [
    { correct: true, status: 'correct' },
    { correct: false, status: 'incorrect' },
    { correct: false, status: 'blank' },
  ]
  const score = examScore(results, { bonne: 0.5, mauvaise: -1, absente: 0 }, 20)
  assert.ok(score.raw < 0)
  assert.equal(abstentionCost(results, { bonne: 0.5, mauvaise: -1, absente: 0 }), 1)
})

test('normalisation accents', () => {
  assert.equal(normalizeText('Été'), normalizeText('ete'))
})

test('tirage poids ignore thème vide et tranche les égalités', () => {
  const items = [
    { id: '1', type: 'qcm', theme: 'a' },
    { id: '2', type: 'qcm', theme: 'a' },
    { id: '3', type: 'qcm', theme: 'b' },
  ]
  const themes = [
    { id: 'empty', titre: 'vide', poids: 90 },
    { id: 'a', titre: 'A', poids: 5 },
    { id: 'b', titre: 'B', poids: 5 },
  ]
  const drawn = drawByWeight(items, themes, 2, { rng: seededRng(3) })
  assert.equal(drawn.length, 2)
  assert.ok(!drawn.some((i) => i.theme === 'empty'))
})

test('entraînement priorise ratées puis neuves', () => {
  const items = [
    { id: 'n', type: 'qcm', theme: 'a' },
    { id: 'm', type: 'qcm', theme: 'a' },
    { id: 's', type: 'qcm', theme: 'a' },
  ]
  const picked = pickPractice(items, { missedIds: new Set(['m']), seenIds: new Set(['s']), count: 3, rng: () => 0 })
  assert.equal(picked[0].id, 'm')
  assert.equal(picked[1].id, 'n')
})

test('carnet d erreurs reconnait again et incorrect', () => {
  assert.equal(missedResult('again'), true)
  assert.equal(missedResult('incorrect'), true)
  assert.equal(missedResult('good'), false)
})

test('maîtrise compte les questions non vues', () => {
  const items = [
    { id: '1', theme: 'grafana' },
    { id: '2', theme: 'grafana' },
    { id: '3', theme: 'grafana' },
  ]
  const mastery = masteryByTheme(items, [{ item_id: '1', result: 'correct' }])
  assert.equal(mastery.grafana, 1 / 3)
})

test('thème conseillé poids × (1-maîtrise)', () => {
  const themes = [{ id: 'a', poids: 10 }, { id: 'b', poids: 90 }]
  const mastery = masteryByTheme(
    [{ id: '1', theme: 'a' }, { id: '2', theme: 'b' }],
    [{ item_id: '2', result: 'correct' }],
  )
  const sug = suggestedTheme(themes, mastery)
  assert.equal(sug.id, 'a')
})

test('fsrs again vs easy', () => {
  const again = reviewCard({}, 'again', 0)
  const easy = reviewCard({ reps: 2, stability: 2, last: 0 }, 'easy', 86_400_000)
  assert.ok(again.due < easy.due)
  assert.equal(ratingFromAnswer(false), 'again')
  assert.equal(ratingFromAnswer(true, 'high', 1000), 'easy')
})
