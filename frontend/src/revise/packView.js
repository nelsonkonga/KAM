export function exposeTitle(source) {
  return String(source?.titre || '').replace(/^exposé\s+/i, '').trim() || source?.id || ''
}

export function stripMarkdown(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]+`/g, ' ')
    .replace(/^#+\s*/gm, '')
    .replace(/[*_>#-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function paperMinutes(source, items) {
  if (source?.id === 'annales-sn-2022') return 180
  const list = items || []
  const open = list.filter((item) => item.type === 'ouverte' || item.type === 'probleme').length
  return Math.max(20, Math.round((list.length - open) * 1.5 + open * 8))
}

function ficheFor(pack, source) {
  return (pack.fiches || []).find((fiche) => fiche.origine?.source === source.id || fiche.id === `fiche-${source.id}`)
}

function descriptionFor(pack, source) {
  const fiche = ficheFor(pack, source)
  const text = stripMarkdown(fiche?.contenu || '')
  if (text.length > 48) return text.slice(0, 220).replace(/\s+\S*$/, '') + (text.length > 220 ? '…' : '')
  const n = (source.ordre_officiel || []).length
  return `${exposeTitle(source)} : QCM de l'exposé, ${n} questions.`
}

function fillFiche(fiche, items) {
  const bare = stripMarkdown(fiche.contenu || '')
  if (bare.length >= 48) return fiche
  const sourceId = fiche.origine?.source && fiche.origine.source !== 'drive'
    ? fiche.origine.source
    : String(fiche.id || '').replace(/^fiche-/, '')
  const bullets = items
    .filter((item) => item.source === sourceId)
    .map((item) => String(item.explication || item.detail || '').replace(/^Explication\s*:\s*/i, '').trim())
    .filter((line) => line.length > 12)
    .slice(0, 12)
  const title = fiche.titre || sourceId
  const body = [
    `# ${title}`,
    '',
    bullets.length ? bullets.map((line) => `- ${line}`).join('\n') : `- ${title}`,
    '',
  ].join('\n')
  return { ...fiche, contenu: body }
}

export function presentPack(pack) {
  if (!pack) return pack
  const sources = pack.sources || []
  const items = (pack.items || []).map((item) => {
    const source = sources.find((row) => row.id === item.source)
    if (source?.categorie === 'expose') return { ...item, theme: source.id, courseTheme: item.theme }
    return { ...item }
  })
  const fiches = (pack.fiches || []).map((fiche) => fillFiche(fiche, items))
  const filled = { ...pack, items, fiches }
  const exposeThemes = sources
    .filter((source) => source.categorie === 'expose')
    .map((source) => ({
      id: source.id,
      titre: exposeTitle(source),
      parent: null,
      poids: (source.ordre_officiel || []).length || 10,
      icone: 'school',
      description: descriptionFor(filled, source),
      categorie: 'expose',
    }))
  const used = new Set(items.map((item) => item.theme))
  const rest = (pack.themes || []).filter((theme) => used.has(theme.id) && !exposeThemes.some((row) => row.id === theme.id))
  const themes = [...exposeThemes, ...rest].map((theme) => ({
    ...theme,
    sources: [...new Set(items.filter((item) => item.theme === theme.id).map((item) => item.source).filter(Boolean))],
  }))
  return { ...filled, themes }
}

export function papersByYear(pack) {
  const sources = (pack.sources || []).filter((source) => source.categorie === 'annale')
  const years = [...new Set(sources.map((source) => source.annee).filter(Boolean))].sort((a, b) => b - a)
  return years.map((year) => ({
    year,
    papers: sources.filter((source) => source.annee === year),
  }))
}
