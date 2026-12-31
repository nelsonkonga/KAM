export function shuffle(list, rng = Math.random) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function shuffleChoices(item, rng = Math.random) {
  if (item.type !== 'qcm' || item.ordre_fixe) return item
  const origin = item.choixOrigine || item.choix
  const order = shuffle(origin.map((_, i) => String(i)), rng)
  return {
    ...item,
    choixOrigine: origin,
    choixIds: order,
    choix: order.map((id) => origin[Number(id)]),
    reponses: item.reponses,
  }
}

export function missedResult(result) {
  return result === 'incorrect' || result === 'again'
}

export function pickPractice(items, { theme, family, source, unseenFirst = true, missedIds = new Set(), seenIds = new Set(), dueIds = new Set(), count = 10, rng = Math.random } = {}) {
  let pool = items.filter((item) => item.type !== 'flashcard')
  if (theme) pool = pool.filter((item) => item.theme === theme)
  if (family) pool = pool.filter((item) => item.famille === family || item.theme === family)
  if (source) pool = pool.filter((item) => item.source === source)
  const due = pool.filter((item) => dueIds.has(item.id))
  const missed = pool.filter((item) => missedIds.has(item.id) && !dueIds.has(item.id))
  const unseen = pool.filter((item) => !seenIds.has(item.id) && !missedIds.has(item.id) && !dueIds.has(item.id))
  const rest = pool.filter((item) => seenIds.has(item.id) && !missedIds.has(item.id) && !dueIds.has(item.id))
  const ordered = unseenFirst
    ? [...shuffle(due, rng), ...shuffle(missed, rng), ...shuffle(unseen, rng), ...shuffle(rest, rng)]
    : shuffle(pool, rng)
  return ordered.slice(0, count)
}

export function drawByWeight(items, themes, count, { types, rng = Math.random } = {}) {
  const usable = items.filter((item) => {
    if (types && types.length && !types.includes(item.type)) return false
    return item.type !== 'flashcard'
  })
  const byTheme = new Map()
  for (const item of usable) {
    if (!byTheme.has(item.theme)) byTheme.set(item.theme, [])
    byTheme.get(item.theme).push(item)
  }
  const live = (themes || []).filter((theme) => (byTheme.get(theme.id) || []).length > 0)
  const totalWeight = live.reduce((sum, theme) => sum + (theme.poids || 0), 0)
  if (live.length === 0 || count <= 0) return []
  const quotas = live.map((theme) => {
    const share = totalWeight > 0 ? ((theme.poids || 0) / totalWeight) * count : count / live.length
    return { theme, floor: Math.floor(share), frac: share - Math.floor(share), n: Math.floor(share) }
  })
  let assigned = quotas.reduce((sum, q) => sum + q.n, 0)
  quotas.sort((a, b) => b.frac - a.frac || String(a.theme.id).localeCompare(String(b.theme.id)))
  let i = 0
  while (assigned < count && i < quotas.length * 4) {
    const q = quotas[i % quotas.length]
    const available = byTheme.get(q.theme.id).length
    if (q.n < available) {
      q.n += 1
      assigned += 1
    }
    i += 1
    if (quotas.every((row) => row.n >= (byTheme.get(row.theme.id) || []).length)) break
  }
  const picked = []
  const used = new Set()
  for (const q of quotas) {
    const pool = shuffle(byTheme.get(q.theme.id), rng).filter((item) => !used.has(item.id))
    for (const item of pool.slice(0, q.n)) {
      picked.push(item)
      used.add(item.id)
    }
  }
  if (picked.length < count) {
    const extra = shuffle(usable.filter((item) => !used.has(item.id)), rng)
    picked.push(...extra.slice(0, count - picked.length))
  }
  return shuffle(picked.slice(0, count), rng)
}

export function officialOrder(items, source) {
  const byId = Object.fromEntries(items.map((item) => [item.id, item]))
  const order = source.ordre_officiel || []
  return order.map((id) => byId[id]).filter(Boolean)
}

export function themeProgress(items, events) {
  const stats = {}
  for (const item of items) {
    if (!stats[item.theme]) stats[item.theme] = { total: 0, seen: 0, correct: 0 }
    stats[item.theme].total += 1
  }
  const last = new Map()
  for (const event of events || []) {
    last.set(String(event.item_id ?? event.itemId), event)
  }
  for (const item of items) {
    const event = last.get(String(item.id))
    if (!event) continue
    const row = stats[item.theme]
    row.seen += 1
    const rating = event.result
    if (rating === 'correct' || rating === 'good' || rating === 'easy' || rating === 'hard') row.correct += 1
  }
  const result = {}
  for (const [theme, row] of Object.entries(stats)) {
    result[theme] = { ...row, ratio: row.total === 0 ? 0 : row.correct / row.total }
  }
  return result
}

export function masteryByTheme(items, events) {
  const progress = themeProgress(items, events)
  const result = {}
  for (const [theme, row] of Object.entries(progress)) result[theme] = row.ratio
  return result
}

export function suggestedTheme(themes, mastery) {
  let best = null
  let score = -1
  for (const theme of themes || []) {
    const m = mastery[theme.id] ?? 0
    const value = (theme.poids || 0) * (1 - m)
    if (value > score || (value === score && best && theme.id < best.id)) {
      score = value
      best = theme
    }
  }
  return best
}

function themeOf(items, id) {
  return items.find((item) => item.id === id)?.theme
}

export function seededRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}
