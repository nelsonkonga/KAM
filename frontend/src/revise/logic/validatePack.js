const ITEM_TYPES = ['qcm', 'vrai_faux', 'reponse_courte', 'numerique', 'trous', 'appariement', 'ordre', 'ouverte', 'probleme', 'flashcard']
const STATUTS = ['officiel', 'etabli', 'notes', 'discute']
const HTML = /<\/?[a-z][\s\S]*>/i
const SCRIPT = /javascript:|data:text\/html|<script/i
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MAX_ITEMS = 4000
const MAX_DEPTH = 8

export function validatePack(pack, options = {}) {
  const issues = []
  const mediaNames = new Set(options.mediaNames || [])
  const previous = options.previous || null

  function error(path, message, hint) {
    issues.push({ path, severity: 'error', message, hint: hint || '' })
  }
  function warn(path, message, hint) {
    issues.push({ path, severity: 'warning', message, hint: hint || '' })
  }

  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
    error('', 'Le pack doit être un objet JSON.')
    return report(issues, pack)
  }
  if (pack.format !== 'kam-pack') error('format', 'Doit valoir "kam-pack".')
  if (pack.schemaVersion !== 1) error('schemaVersion', 'Seule la version 1 est acceptée.')
  const matiere = pack.matiere
  if (!matiere || typeof matiere !== 'object') error('matiere', 'Objet matière obligatoire.')
  else {
    if (!SLUG.test(matiere.id || '')) error('matiere.id', 'Identifiant de matière invalide.')
    if (!matiere.titre) error('matiere.titre', 'Titre obligatoire.')
    if (matiere.langue !== 'fr' && matiere.langue !== 'en') error('matiere.langue', 'Langue fr ou en.')
  }
  const themes = array(pack.themes)
  const sources = array(pack.sources)
  const formats = array(pack.formats_examen)
  const fiches = array(pack.fiches)
  const glossaire = array(pack.glossaire)
  const items = array(pack.items)
  if (!pack.bareme || !numberish(pack.bareme.bonne) || !numberish(pack.bareme.mauvaise) || !numberish(pack.bareme.absente)) {
    error('bareme', 'Barème {bonne, mauvaise, absente} obligatoire.')
  }
  if (items.length > MAX_ITEMS) error('items', `Au plus ${MAX_ITEMS} questions.`)

  const themeIds = new Set()
  themes.forEach((theme, i) => {
    const p = `themes[${i}]`
    if (!ID.test(theme.id || '')) error(`${p}.id`, 'Identifiant de thème invalide.')
    if (themeIds.has(theme.id)) error(`${p}.id`, 'Thème en double.')
    themeIds.add(theme.id)
    if (!theme.titre) error(`${p}.titre`, 'Titre obligatoire.')
    if (typeof theme.poids !== 'number' || theme.poids < 0) error(`${p}.poids`, 'Poids numérique ≥ 0.')
    if (theme.parent && !themeIds.has(theme.parent) && !themes.some((t) => t.id === theme.parent)) {
      warn(`${p}.parent`, 'Parent non encore vu ; il doit exister.')
    }
  })
  themes.forEach((theme, i) => {
    if (theme.parent && !themeIds.has(theme.parent)) error(`themes[${i}].parent`, 'Thème parent inconnu.')
  })

  const sourceIds = new Set()
  sources.forEach((source, i) => {
    const p = `sources[${i}]`
    if (!ID.test(source.id || '')) error(`${p}.id`, 'Identifiant de source invalide.')
    if (sourceIds.has(source.id)) error(`${p}.id`, 'Source en double.')
    sourceIds.add(source.id)
    const cats = ['annale', 'cours', 'expose', 'autre']
    if (!cats.includes(source.categorie)) error(`${p}.categorie`, 'Catégorie inconnue.')
  })

  const ficheIds = new Set()
  fiches.forEach((fiche, i) => {
    const p = `fiches[${i}]`
    if (!ID.test(fiche.id || '')) error(`${p}.id`, 'Identifiant de fiche invalide.')
    if (ficheIds.has(fiche.id)) error(`${p}.id`, 'Fiche en double.')
    ficheIds.add(fiche.id)
    if (fiche.theme && !themeIds.has(fiche.theme)) error(`${p}.theme`, 'Thème inconnu.')
  })

  glossaire.forEach((entry, i) => {
    if (!entry.terme || !entry.definition) error(`glossaire[${i}]`, 'Terme et définition obligatoires.')
    if (entry.fiche && !ficheIds.has(entry.fiche)) error(`glossaire[${i}].fiche`, 'Fiche inconnue.')
  })

  formats.forEach((format, i) => {
    const p = `formats_examen[${i}]`
    if (!ID.test(format.id || '')) error(`${p}.id`, 'Identifiant invalide.')
    if (!format.questions || format.questions < 1) error(`${p}.questions`, 'Nombre de questions ≥ 1.')
    if (!['poids', 'officiel'].includes(format.tirage)) error(`${p}.tirage`, 'Tirage poids ou officiel.')
  })

  const itemIds = new Set()
  const usedMedia = new Set()
  items.forEach((item, i) => {
    const p = `items[${i}]`
    if (!item || typeof item !== 'object') {
      error(p, 'Item invalide.')
      return
    }
    if (!ID.test(item.id || '')) error(`${p}.id`, 'Identifiant d’item invalide.')
    if (itemIds.has(item.id)) error(`${p}.id`, 'Identifiant d’item déjà utilisé.')
    itemIds.add(item.id)
    if (!ITEM_TYPES.includes(item.type)) error(`${p}.type`, 'Type d’item inconnu.')
    if (!themeIds.has(item.theme)) error(`${p}.theme`, 'Thème inconnu.')
    if (item.source && !sourceIds.has(item.source)) error(`${p}.source`, 'Source inconnue.')
    if (item.fiche && !ficheIds.has(item.fiche)) error(`${p}.fiche`, 'Fiche inconnue.')
    if (item.difficulte != null && (item.difficulte < 1 || item.difficulte > 5)) error(`${p}.difficulte`, 'Difficulté 1 à 5.')
    for (const media of array(item.media)) {
      usedMedia.add(media)
      if (mediaNames.size && !mediaNames.has(media)) error(`${p}.media`, `Média manquant : ${media}`)
    }
    if (item.type !== 'flashcard') {
      if (!item.corrige || !STATUTS.includes(item.corrige.statut)) {
        error(`${p}.corrige`, 'Corrigé obligatoire (officiel, etabli, notes ou discute).')
      }
    }
    if (item.type === 'ouverte' && !item.corrige) error(`${p}.corrige`, 'Question ouverte sans corrigé refusée.')
    checkType(item, p, error)
  })

  sources.forEach((source, i) => {
    for (const id of array(source.ordre_officiel)) {
      if (!itemIds.has(id)) error(`sources[${i}].ordre_officiel`, `Question inconnue ${id}.`)
    }
  })

  if (mediaNames.size) {
    for (const name of mediaNames) {
      if (!usedMedia.has(name)) warn('media', `Fichier orphelin ${name}.`)
    }
  }

  if (previous && previous.items) {
    const oldIds = new Set(previous.items.map((it) => it.id))
    for (const id of oldIds) {
      if (!itemIds.has(id)) warn('diff', `Question supprimée : ${id}.`)
    }
    const oldBy = Object.fromEntries(previous.items.map((it) => [it.id, it]))
    for (const item of items) {
      const old = oldBy[item.id]
      if (old && JSON.stringify(correctBlock(old)) !== JSON.stringify(correctBlock(item))) {
        warn(`items:${item.id}`, 'Corrigé modifié par rapport à la version publiée.', JSON.stringify({ avant: correctBlock(old), apres: correctBlock(item) }))
      }
    }
  }

  return report(issues, pack)
}

function checkType(item, p, error) {
  if (item.type === 'qcm') {
    if (!Array.isArray(item.choix) || item.choix.length < 2) error(`${p}.choix`, 'Au moins deux choix.')
    if (!Array.isArray(item.reponses) || item.reponses.length < 1) error(`${p}.reponses`, 'Au moins une bonne réponse.')
    const n = (item.choix || []).length
    for (const idx of item.reponses || []) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= n) error(`${p}.reponses`, 'Index hors bornes.')
    }
  }
  if (item.type === 'vrai_faux' && typeof item.reponse !== 'boolean') error(`${p}.reponse`, 'Booléen attendu.')
  if (item.type === 'reponse_courte' && (!Array.isArray(item.acceptees) || item.acceptees.length < 1)) {
    error(`${p}.acceptees`, 'Au moins une réponse acceptée.')
  }
  if (item.type === 'numerique' && typeof item.valeur !== 'number') error(`${p}.valeur`, 'Nombre attendu.')
  if (item.type === 'trous') {
    if (!item.texte || !Array.isArray(item.trous)) error(`${p}.trous`, 'Texte et trous obligatoires.')
  }
  if (item.type === 'appariement' && (!Array.isArray(item.paires) || item.paires.length < 2)) {
    error(`${p}.paires`, 'Au moins deux paires.')
  }
  if (item.type === 'ordre' && (!Array.isArray(item.elements) || item.elements.length < 2)) {
    error(`${p}.elements`, 'Au moins deux éléments.')
  }
  if (item.type === 'ouverte' && (!item.reponse_modele || !Array.isArray(item.criteres) || item.criteres.length < 1)) {
    error(`${p}`, 'Modèle et critères obligatoires.')
  }
  if (item.type === 'probleme' && (!Array.isArray(item.parties) || item.parties.length < 1)) {
    error(`${p}.parties`, 'Au moins une partie.')
  }
  if (item.type === 'flashcard' && (!item.recto || !item.verso)) error(`${p}`, 'Recto et verso obligatoires.')
}

function report(issues, pack) {
  const htmlIssue = findHtml(pack, '')
  if (htmlIssue) issues.push({ path: htmlIssue, severity: 'error', message: 'HTML ou script interdit. Markdown restreint seulement.', hint: '' })
  const errors = issues.filter((i) => i.severity === 'error')
  return {
    ok: errors.length === 0,
    issues,
    stats: stats(pack),
  }
}

function findHtml(value, path, depth = 0) {
  if (depth > MAX_DEPTH) return path
  if (typeof value === 'string' && (HTML.test(value) || SCRIPT.test(value))) return path
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const hit = findHtml(value[i], `${path}[${i}]`, depth + 1)
      if (hit) return hit
    }
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      const hit = findHtml(child, path ? `${path}.${key}` : key, depth + 1)
      if (hit) return hit
    }
  }
  return null
}

function stats(pack) {
  if (!pack || !Array.isArray(pack.items)) return { items: 0, byType: {}, byTheme: {} }
  const byType = {}
  const byTheme = {}
  for (const item of pack.items) {
    byType[item.type] = (byType[item.type] || 0) + 1
    byTheme[item.theme] = (byTheme[item.theme] || 0) + 1
  }
  return { items: pack.items.length, byType, byTheme }
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function numberish(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function correctBlock(item) {
  const copy = { ...item }
  delete copy.explication
  return copy
}
