/** FSRS-4.5 (poids par défaut d'open-spaced-repetition). Pas de dépendance npm. */
export const FSRS_W = [0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61]

const DAY = 24 * 60 * 60 * 1000

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function initStability(grade) {
  return Math.max(FSRS_W[grade - 1], 0.1)
}

function initDifficulty(grade) {
  return clamp(FSRS_W[4] - Math.exp(FSRS_W[5] * (grade - 1)) + 1, 1, 10)
}

function retrievability(elapsedDays, stability) {
  return Math.pow(1 + elapsedDays / (9 * Math.max(stability, 0.1)), -1)
}

function nextDifficulty(difficulty, grade) {
  const next = difficulty - FSRS_W[6] * (grade - 3)
  return clamp(FSRS_W[7] * initDifficulty(3) + (1 - FSRS_W[7]) * next, 1, 10)
}

function nextRecallStability(difficulty, stability, retr, grade) {
  const hard = grade === 2 ? FSRS_W[15] : 1
  const easy = grade === 4 ? FSRS_W[16] : 1
  return stability * (1 + Math.exp(FSRS_W[8])
    * (11 - difficulty)
    * Math.pow(stability, -FSRS_W[9])
    * (Math.exp(FSRS_W[10] * (1 - retr)) - 1)
    * hard
    * easy)
}

function nextForgetStability(difficulty, stability, retr) {
  return FSRS_W[11]
    * Math.pow(difficulty, -FSRS_W[12])
    * (Math.pow(stability + 1, FSRS_W[13]) - 1)
    * Math.exp((1 - retr) * FSRS_W[14])
}

function intervalDays(stability, retention) {
  const r = clamp(retention, 0.7, 0.99)
  return Math.max(1 / 1440, stability * 9 * (1 / r - 1))
}

export function reviewCard(state, rating, now = Date.now(), retention = 0.9) {
  const grade = { again: 1, hard: 2, good: 3, easy: 4 }[rating] || 1
  const last = state?.last || state?.updated || null
  const prevS = state?.stability || 0
  const prevD = state?.difficulty || 5
  const reps = state?.reps || 0
  const lapses = state?.lapses || 0
  let difficulty
  let stability
  let nextReps = reps
  let nextLapses = lapses
  if (reps === 0 || prevS <= 0) {
    difficulty = initDifficulty(grade)
    stability = initStability(grade)
    nextReps = grade === 1 ? 0 : 1
    nextLapses = grade === 1 ? lapses + 1 : lapses
  } else {
    const elapsed = Math.max(0, (now - (last || now)) / DAY)
    const retr = retrievability(elapsed, prevS)
    difficulty = nextDifficulty(prevD, grade)
    if (grade === 1) {
      stability = Math.min(prevS, nextForgetStability(difficulty, prevS, retr))
      nextReps = 0
      nextLapses = lapses + 1
    } else {
      stability = nextRecallStability(difficulty, prevS, retr, grade)
      nextReps = reps + 1
    }
  }
  const due = now + intervalDays(stability, retention) * DAY
  return {
    due,
    stability,
    difficulty,
    reps: nextReps,
    lapses: nextLapses,
    last: now,
  }
}

export function ratingFromAnswer(correct, confidence, durationMs) {
  if (!correct) return 'again'
  if (confidence === 'low') return 'hard'
  if (confidence === 'high' && durationMs != null && durationMs < 8000) return 'easy'
  return 'good'
}

export function dueItems(items, states, now = Date.now()) {
  return items.filter((item) => {
    const state = states[item.id]
    if (!state) return true
    return (state.due || 0) <= now
  })
}
