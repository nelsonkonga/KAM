export function normalizeText(value, mode = 'plain') {
  let text = String(value ?? '').trim()
  text = text.normalize('NFD').replace(/\p{M}/gu, '')
  text = text.replace(/\s+/g, ' ')
  if (mode !== 'commande') text = text.toLowerCase()
  return text
}

export function gradeItem(item, answer, options = {}) {
  if (answer == null || answer === '' || (Array.isArray(answer) && answer.length === 0)) {
    return { status: 'blank', score: 0, correct: false }
  }
  switch (item.type) {
    case 'qcm':
      return gradeQcm(item, answer, options.partial)
    case 'vrai_faux':
      return bool(answer === item.reponse)
    case 'reponse_courte':
      return gradeShort(item, answer)
    case 'numerique':
      return gradeNumeric(item, answer)
    case 'trous':
      return gradeBlanks(item, answer)
    case 'appariement':
      return gradePairs(item, answer)
    case 'ordre':
      return gradeOrder(item, answer, options.partial)
    case 'ouverte':
      return { status: 'self', score: null, correct: null, criteres: item.criteres || [] }
    case 'probleme':
      return gradeProblem(item, answer, options)
    case 'flashcard':
      return { status: answer, score: ['good', 'easy'].includes(answer) ? 1 : 0, correct: ['good', 'easy'].includes(answer) }
    default:
      return { status: 'unknown', score: 0, correct: false }
  }
}

function bool(ok) {
  return { status: ok ? 'correct' : 'incorrect', score: ok ? 1 : 0, correct: ok }
}

function gradeQcm(item, answer, partial) {
  const expected = [...(item.reponses || [])].sort((a, b) => a - b)
  const given = [...asIndexList(answer)].sort((a, b) => a - b)
  const same = expected.length === given.length && expected.every((v, i) => v === given[i])
  if (same) return bool(true)
  if (partial && given.length) {
    const good = given.filter((v) => expected.includes(v)).length
    const bad = given.filter((v) => !expected.includes(v)).length
    const score = Math.max(0, good / expected.length - bad / expected.length)
    return { status: score > 0 ? 'partial' : 'incorrect', score, correct: false }
  }
  return bool(false)
}

function asIndexList(answer) {
  if (Array.isArray(answer)) return answer.map(Number)
  if (typeof answer === 'number') return [answer]
  return []
}

function gradeShort(item, answer) {
  const mode = item.normalisation === 'commande' || item.mode === 'commande' ? 'commande' : 'plain'
  const got = normalizeText(answer, mode)
  const ok = (item.acceptees || []).some((accepted) => normalizeText(accepted, mode) === got)
  return bool(ok)
}

function gradeNumeric(item, answer) {
  const value = Number(String(answer).replace(',', '.'))
  if (!Number.isFinite(value)) return bool(false)
  const tol = item.tolerance ?? 0
  return bool(Math.abs(value - item.valeur) <= tol)
}

function gradeBlanks(item, answer) {
  const given = Array.isArray(answer) ? answer : []
  const holes = item.trous || []
  let good = 0
  holes.forEach((hole, i) => {
    const accepted = Array.isArray(hole) ? hole : hole.acceptees || []
    const got = normalizeText(given[i])
    if (accepted.some((a) => normalizeText(a) === got)) good += 1
  })
  if (good === holes.length) return bool(true)
  if (good === 0) return bool(false)
  return { status: 'partial', score: good / holes.length, correct: false }
}

function gradePairs(item, answer) {
  const given = Array.isArray(answer) ? answer : []
  const pairs = item.paires || []
  let good = 0
  pairs.forEach((pair, i) => {
    const right = Array.isArray(pair) ? pair[1] : pair.droit
    if (given[i] === right) good += 1
  })
  if (good === pairs.length) return bool(true)
  if (good === 0) return bool(false)
  return { status: 'partial', score: good / pairs.length, correct: false }
}

function gradeOrder(item, answer, partial) {
  const expected = item.elements || []
  const given = Array.isArray(answer) ? answer : []
  if (expected.length === given.length && expected.every((v, i) => v === given[i])) return bool(true)
  if (!partial) return bool(false)
  let good = 0
  expected.forEach((v, i) => {
    if (given[i] === v) good += 1
  })
  return { status: good ? 'partial' : 'incorrect', score: good / expected.length, correct: false }
}

function gradeProblem(item, answer, options) {
  const parts = item.parties || []
  const given = answer && typeof answer === 'object' ? answer : {}
  const results = parts.map((part) => gradeItem(part, given[part.id], options))
  const score = results.reduce((sum, r) => sum + (r.score || 0), 0) / Math.max(parts.length, 1)
  const all = results.every((r) => r.correct)
  return { status: all ? 'correct' : score > 0 ? 'partial' : 'incorrect', score, correct: all, parties: results }
}

export function examScore(results, bareme, outOf = 20) {
  const b = bareme || { bonne: 0.5, mauvaise: -1, absente: 0 }
  let raw = 0
  let max = 0
  for (const row of results) {
    max += b.bonne
    if (row.status === 'blank' || row.status === 'skipped') raw += b.absente
    else if (row.correct) raw += b.bonne
    else if (row.status === 'partial') raw += b.bonne * (row.score || 0)
    else raw += b.mauvaise
  }
  const grade = max === 0 ? 0 : Math.max(0, (raw / max) * outOf)
  return { raw, max, grade: Math.round(grade * 100) / 100 }
}

export function abstentionCost(results, bareme) {
  const b = bareme || { bonne: 0.5, mauvaise: -1, absente: 0 }
  let lost = 0
  for (const row of results) {
    if (!row.correct && row.status !== 'blank' && row.status !== 'skipped') {
      lost += b.absente - b.mauvaise
    }
  }
  return lost
}
