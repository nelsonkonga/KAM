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

function toolIdFromSource(source) {
  return String(source?.id || '').replace(/^expose-/, '')
}

export function presentPack(pack) {
  if (!pack) return pack
  const sources = pack.sources || []
  const knownThemes = new Set((pack.themes || []).map((theme) => theme.id))
  const items = (pack.items || []).map((item) => {
    const source = sources.find((row) => row.id === item.source)
    if (source?.categorie === 'expose') {
      const toolId = toolIdFromSource(source)
      const current = (pack.themes || []).find((theme) => theme.id === item.theme)
      const keep = knownThemes.has(item.theme) && current?.categorie !== 'famille' && item.theme !== source.famille
      const theme = keep ? item.theme : (knownThemes.has(toolId) ? toolId : toolId || source.id)
      return { ...item, theme, famille: item.famille || source.famille, courseTheme: item.theme }
    }
    return { ...item }
  })
  const fiches = (pack.fiches || []).map((fiche) => fillFiche(fiche, items))
  const filled = { ...pack, items, fiches }
  const existingExpose = (pack.themes || []).filter((theme) => theme.categorie === 'expose' || theme.parent)
  const exposeThemes = existingExpose.length
    ? existingExpose.map((theme) => ({
      ...theme,
      titre: theme.titre || exposeTitle({ titre: theme.id }),
      description: theme.description || descriptionFor(filled, sources.find((source) => toolIdFromSource(source) === theme.id)),
      categorie: theme.categorie || 'expose',
    }))
    : sources
      .filter((source) => source.categorie === 'expose')
      .map((source) => ({
        id: toolIdFromSource(source) || source.id,
        titre: exposeTitle(source),
        parent: source.famille || null,
        poids: (source.ordre_officiel || []).length || 10,
        icone: 'school',
        description: descriptionFor(filled, source),
        categorie: 'expose',
        famille: source.famille,
      }))
  const families = (pack.themes || []).filter((theme) => theme.categorie === 'famille')
  const used = new Set(items.map((item) => item.theme))
  const rest = (pack.themes || []).filter((theme) => used.has(theme.id) && !exposeThemes.some((row) => row.id === theme.id) && theme.categorie !== 'famille')
  const themes = [...families, ...exposeThemes, ...rest].map((theme) => ({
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

export function familyThemes(pack) {
  return (pack?.themes || []).filter((theme) => theme.categorie === 'famille')
}

export function toolThemes(pack, familyId) {
  return (pack?.themes || []).filter((theme) => {
    if (theme.categorie !== 'expose' && !theme.parent) return false
    if (theme.categorie === 'famille') return false
    if (familyId) return theme.parent === familyId
    return theme.categorie === 'expose' || Boolean(theme.parent)
  })
}
