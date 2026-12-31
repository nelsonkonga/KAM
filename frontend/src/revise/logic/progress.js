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

export function seenCount(events, items) {
  const allowed = items ? new Set(items.map((item) => String(item.id))) : null
  const seen = new Set()
  for (const event of events || []) {
    const id = String(event.item_id ?? event.itemId)
    if (!id || id === 'undefined') continue
    if (allowed && !allowed.has(id)) continue
    seen.add(id)
  }
  return seen.size
}

function mastered(event) {
  const rating = ratingOf(event?.result)
  return rating === 'good' || rating === 'easy' || rating === 'hard'
}

function lastByItem(events) {
  const last = new Map()
  for (const event of events || []) last.set(String(event.item_id ?? event.itemId), event)
  return last
}

// Maîtrise d'un ensemble = cartes dont la dernière réponse est juste, divisé par le nombre de cartes.
// Une carte non vue compte 0. La maîtrise globale est la même formule sur tout le pack,
// donc la moyenne des maîtrises par matière, pondérée par le nombre de cartes.
export function masteryRatio(items, events) {
  const list = items || []
  if (!list.length) return 0
  const last = lastByItem(events)
  const ok = list.filter((item) => mastered(last.get(String(item.id)))).length
  return ok / list.length
}

export function masteryPercent(items, events) {
  return Math.round(masteryRatio(items, events) * 100)
}
