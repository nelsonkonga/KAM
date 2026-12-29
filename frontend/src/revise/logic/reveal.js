import { shuffle } from './draw.js'

export const TIMER_SECONDS = { 1: 20, 2: 25, 3: 32, 4: 40, 5: 45 }
export const DEFAULT_SERIES = 8

export function secondsFor(item) {
  const level = Number(item?.difficulte)
  if (TIMER_SECONDS[level]) return TIMER_SECONDS[level]
  return TIMER_SECONDS[3]
}

export function originalIds(item) {
  return (item?.choix || []).map((_, index) => String(index))
}

export function prepareItem(item, rng = Math.random) {
  if (!item || item.type !== 'qcm') return item
  const ids = originalIds(item)
  const order = shuffle(ids, rng)
  return {
    ...item,
    choixOrigine: item.choixOrigine || item.choix,
    choixIds: order,
    choix: order.map((id) => (item.choixOrigine || item.choix)[Number(id)]),
  }
}

export function prepareQueue(items, rng = Math.random) {
  return shuffle(items || [], rng).map((item) => prepareItem(item, rng))
}

export function hasAttempt(choice, guess) {
  const picked = Array.isArray(choice) ? choice.length > 0 : Boolean(choice)
  return picked || String(guess || '').trim().length > 0
}

export function expectedIds(item) {
  return [...(item?.reponses || [])].map((value) => String(value)).sort()
}

export function gradeReveal(item, choice) {
  const given = [...(Array.isArray(choice) ? choice : choice == null || choice === '' ? [] : [choice])]
    .map((value) => String(value))
    .sort()
  if (given.length === 0) return { status: 'blank', score: 0, correct: false, given }
  const expected = expectedIds(item)
  const same = expected.length === given.length && expected.every((value, index) => value === given[index])
  return { status: same ? 'correct' : 'incorrect', score: same ? 1 : 0, correct: same, given }
}

export function labelsFor(item, ids) {
  const origin = item?.choixOrigine || item?.choix || []
  return (ids || []).map((id) => origin[Number(id)]).filter(Boolean)
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0))
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function copyReport({ score, total, durationSeconds, theme, rows, comments, generalComment }) {
  const lines = [
    `Score : ${score}/${total}`,
    `Temps : ${formatDuration(durationSeconds)}`,
    `Thème : ${theme || 'Tous'}`,
    '',
  ]
  const missed = (rows || []).filter((row) => !row.correct)
  if (missed.length === 0) {
    lines.push('Aucune erreur.')
  } else {
    lines.push('Questions fausses ou sans réponse :')
    missed.forEach((row, index) => {
      const given = labelsFor(row.item, row.given)
      const expected = labelsFor(row.item, expectedIds(row.item))
      lines.push(`${index + 1}. ${strip(row.item.enonce)}`)
      lines.push(`   Votre réponse : ${given.length ? given.join(' ; ') : (row.guess ? row.guess : 'Sans réponse')}`)
      lines.push(`   Réponse attendue : ${expected.join(' ; ')}`)
      if (row.comment) lines.push(`   Commentaire : ${row.comment}`)
    })
  }
  const notes = (comments || []).filter(Boolean)
  if (notes.length || generalComment) {
    lines.push('')
    lines.push('Commentaires :')
    notes.forEach((note) => lines.push(`- ${note}`))
    if (generalComment) lines.push(`- Général : ${generalComment}`)
  }
  return lines.join('\n')
}

function strip(text) {
  return String(text || '').replace(/`/g, '').replace(/\s+/g, ' ').trim()
}
