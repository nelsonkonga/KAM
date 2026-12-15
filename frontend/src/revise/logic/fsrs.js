/** Repli SM-2 maison (licence interne). ts-fsrs n'est pas ajouté au palier A. */
export function reviewCard(state, rating, now = Date.now()) {
  const card = {
    due: state?.due || now,
    stability: state?.stability || 0,
    difficulty: state?.difficulty || 5,
    reps: state?.reps || 0,
    lapses: state?.lapses || 0,
  }
  const grade = { again: 1, hard: 2, good: 3, easy: 4 }[rating] || 1
  if (grade === 1) {
    card.reps = 0
    card.lapses += 1
    card.stability = 0.4
    card.due = now + 10 * 60 * 1000
    return card
  }
  card.reps += 1
  if (card.reps === 1) card.stability = grade === 4 ? 4 : grade === 3 ? 1 : 0.5
  else card.stability = card.stability * (grade === 4 ? 2.5 : grade === 3 ? 2.1 : 1.3)
  card.difficulty = Math.min(10, Math.max(1, card.difficulty + (4 - grade) * 0.2))
  const days = Math.max(1, Math.round(card.stability))
  card.due = now + days * 24 * 60 * 60 * 1000
  return card
}

export function ratingFromAnswer(correct, confidence, durationMs) {
  if (!correct) return 'again'
  if (confidence === 'low') return 'hard'
  if (confidence === 'high' && durationMs != null && durationMs < 8000) return 'easy'
  return 'good'
}
