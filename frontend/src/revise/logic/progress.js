import { dueItems, reviewCard } from './fsrs.js'

export function ratingOf(result) {
  if (result === 'again' || result === 'hard' || result === 'good' || result === 'easy') return result
  if (result === 'incorrect') return 'again'
  if (result === 'correct') return 'good'
  return null
}

export function cardStates(events) {
  const states = {}
  const ordered = [...(events || [])].sort((a, b) => String(a.client_at || '').localeCompare(String(b.client_at || '')))
  for (const event of ordered) {
    const rating = ratingOf(event.result)
    const itemId = event.item_id ?? event.itemId
    if (!rating || !itemId) continue
    const at = Date.parse(event.client_at || event.clientAt) || Date.now()
    states[itemId] = reviewCard(states[itemId], rating, at)
  }
  return states
}

export function dueCards(items, events, now = Date.now()) {
  return dueItems(items || [], cardStates(events), now)
}

export function missedIds(events) {
  const last = new Map()
  for (const event of events || []) last.set(String(event.item_id ?? event.itemId), event)
  return [...last.values()]
    .filter((event) => event.result === 'incorrect' || event.result === 'again' || event.payload?.correct === false)
    .map((event) => String(event.item_id))
}

export function seenCount(events) {
  return new Set((events || []).map((event) => String(event.item_id ?? event.itemId)).filter((id) => id && id !== 'undefined')).size
}

export function masteryPercent(items, events) {
  const allowed = items ? new Set(items.map((item) => String(item.id))) : null
  const last = new Map()
  for (const event of events || []) {
    const id = String(event.item_id ?? event.itemId)
    if (allowed && !allowed.has(id)) continue
    last.set(id, event)
  }
  const answered = [...last.values()].filter((event) => ratingOf(event.result))
  if (!answered.length) return 0
  const correct = answered.filter((event) => {
    const rating = ratingOf(event.result)
    return rating === 'good' || rating === 'easy' || rating === 'hard'
  }).length
  return Math.round((correct / answered.length) * 100)
}
