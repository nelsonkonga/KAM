export function publicExplanation(text) {
  return String(text || '')
    .replace(/\s*Réponse déduite du fonctionnement standard, non entièrement explicite dans le rapport\./gi, '')
    .replace(/\s*flag\s*:[\s\S]*$/i, '')
    .trim()
}
