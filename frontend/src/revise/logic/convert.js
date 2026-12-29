/** Convertit Aiken, GIFT, KAM-MD et CSV de cartes en pack KAM v1 (brouillon). */

export function detectTextFormat(filename, text) {
  const name = String(filename || '').toLowerCase()
  if (name.endsWith('.csv')) return 'csv'
  if (name.endsWith('.gift') || name.endsWith('.gift.txt')) return 'gift'
  if (name.endsWith('.aiken') || name.endsWith('.aiken.txt')) return 'aiken'
  if (name.endsWith('.md') || name.endsWith('.kam.md')) return 'kam-md'
  if (/^ANSWER:\s*[A-Z]/m.test(text) && /^\s*[A-Z]\.\s/m.test(text)) return 'aiken'
  if (/\{[=~]/.test(text)) return 'gift'
  if (/^---/.test(text) || /^##\s+\S+/m.test(text)) return 'kam-md'
  if (text.includes(',') && text.split('\n').length > 1) return 'csv'
  return 'aiken'
}

export function textToPack(filename, text, slugHint) {
  const kind = detectTextFormat(filename, text)
  const slug = slugify(slugHint || filename.replace(/\.[^.]+$/, '') || 'import')
  if (kind === 'csv') return wrap(slug, parseCsv(text), 'csv')
  if (kind === 'gift') return wrap(slug, parseGift(text), 'gift')
  if (kind === 'kam-md') return wrap(slug, parseKamMd(text), 'kam-md')
  return wrap(slug, parseAiken(text), 'aiken')
}

function wrap(slug, items, origin) {
  if (items.length === 0) {
    return {
      format: 'kam-pack',
      schemaVersion: 1,
      matiere: { id: slug, titre: slug, langue: 'fr' },
      themes: [{ id: 'import', titre: 'Import', parent: null, poids: 100 }],
      sources: [],
      formats_examen: [],
      bareme: { bonne: 0.5, mauvaise: -1, absente: 0 },
      fiches: [],
      glossaire: [],
      items: [],
    }
  }
  return {
    format: 'kam-pack',
    schemaVersion: 1,
    matiere: { id: slug, titre: slug, langue: 'fr', description: `Import ${origin}` },
    themes: [{ id: 'import', titre: 'Import', parent: null, poids: 100 }],
    sources: [{ id: origin, categorie: 'cours', titre: origin, ordre_officiel: items.map((i) => i.id) }],
    formats_examen: [{ id: 'sn', titre: 'SN', questions: Math.min(20, items.length), minutes: 30, types: [...new Set(items.map((i) => i.type))], tirage: 'poids' }],
    bareme: { bonne: 0.5, mauvaise: -1, absente: 0 },
    fiches: [],
    glossaire: [],
    items,
  }
}

export function parseAiken(text) {
  const blocks = String(text).replace(/\r\n/g, '\n').split(/\n{2,}/)
  const items = []
  let n = 1
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.length < 3) continue
    const answerLine = lines.find((l) => /^ANSWER:\s*[A-Z]/i.test(l))
    if (!answerLine) continue
    const letter = answerLine.replace(/^ANSWER:\s*/i, '').trim().charAt(0).toUpperCase()
    const choices = lines.filter((l) => /^[A-Z]\.\s/.test(l))
    const stem = lines.filter((l) => !/^[A-Z]\.\s/.test(l) && !/^ANSWER:/i.test(l)).join(' ')
    const index = letter.charCodeAt(0) - 65
    if (!stem || choices.length < 2 || index < 0 || index >= choices.length) continue
    items.push(item(`aiken-${String(n).padStart(3, '0')}`, 'qcm', stem, {
      choix: choices.map((c) => c.replace(/^[A-Z]\.\s/, '')),
      reponses: [index],
    }))
    n += 1
  }
  return items
}

export function parseGift(text) {
  const chunks = String(text).replace(/\r\n/g, '\n').split(/\n{2,}/)
  const items = []
  let n = 1
  for (const chunk of chunks) {
    const match = chunk.match(/::([^:]+)::\s*([\s\S]*?)\{([\s\S]*)\}/) || chunk.match(/([\s\S]*?)\{([\s\S]*)\}/)
    if (!match) continue
    const title = match.length === 4 ? match[1].trim() : `gift-${n}`
    const stem = (match.length === 4 ? match[2] : match[1]).trim()
    const inner = (match.length === 4 ? match[3] : match[2]).trim()
    if (/^(T|TRUE|F|FALSE)$/i.test(inner)) {
      items.push(item(slugify(title) || `gift-${n}`, 'vrai_faux', stem, { reponse: /^T/i.test(inner) }))
      n += 1
      continue
    }
    const parts = inner.split(/(?=[=~])/).map((p) => p.trim()).filter(Boolean)
    const choix = []
    const reponses = []
    for (const part of parts) {
      if (part.startsWith('=')) {
        reponses.push(choix.length)
        choix.push(part.slice(1).trim())
      } else if (part.startsWith('~')) {
        choix.push(part.slice(1).trim())
      }
    }
    if (stem && choix.length >= 2 && reponses.length) {
      items.push(item(slugify(title) || `gift-${n}`, 'qcm', stem, { choix, reponses }))
      n += 1
    }
  }
  return items
}

export function parseKamMd(text) {
  const body = String(text).replace(/\r\n/g, '\n')
  const items = []
  const sections = body.split(/^##\s+/m).slice(1)
  for (const section of sections) {
    const lines = section.split('\n')
    const id = slugify(lines[0] || '') || `md-${items.length + 1}`
    const map = {}
    const choices = []
    let enonce = []
    let inEnonce = false
    for (const line of lines.slice(1)) {
      const kv = line.match(/^([a-z_]+):\s*(.*)$/)
      if (kv && !inEnonce) {
        map[kv[1]] = kv[2]
        continue
      }
      const check = line.match(/^- \[(x| )\]\s+(.*)$/i)
      if (check) {
        inEnonce = false
        choices.push({ ok: check[1].toLowerCase() === 'x', text: check[2] })
        continue
      }
      if (line.startsWith('enonce:')) {
        inEnonce = true
        enonce.push(line.slice(7).trim())
        continue
      }
      if (inEnonce || (!map.type && line.trim())) enonce.push(line)
    }
    const stem = (map.enonce || enonce.join('\n')).trim()
    const type = map.type || (choices.length ? 'qcm' : 'ouverte')
    if (type === 'qcm' && choices.length >= 2) {
      items.push(item(id, 'qcm', stem, {
        choix: choices.map((c) => c.text),
        reponses: choices.map((c, i) => (c.ok ? i : -1)).filter((i) => i >= 0),
      }))
    } else if (type === 'vrai_faux') {
      items.push(item(id, 'vrai_faux', stem, { reponse: /true|vrai|oui/i.test(map.reponse || '') }))
    } else if (type === 'flashcard') {
      items.push({
        id,
        type: 'flashcard',
        theme: 'import',
        recto: stem,
        verso: map.verso || map.reponse || '',
      })
    }
  }
  return items
}

export function parseCsv(text) {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim())
  const start = /recto|front|question/i.test(lines[0]) ? 1 : 0
  const items = []
  for (let i = start; i < lines.length; i += 1) {
    const cols = splitCsv(lines[i])
    if (cols.length < 2) continue
    items.push({
      id: `card-${String(i).padStart(3, '0')}`,
      type: 'flashcard',
      theme: 'import',
      recto: cols[0],
      verso: cols[1],
    })
  }
  return items
}

function item(id, type, enonce, extra) {
  return {
    id,
    type,
    theme: 'import',
    enonce,
    corrige: { statut: 'etabli', justification: 'import texte' },
    ...extra,
  }
}

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

function splitCsv(line) {
  const out = []
  let cur = ''
  let q = false
  for (const ch of line) {
    if (ch === '"') {
      q = !q
      continue
    }
    if (ch === ',' && !q) {
      out.push(cur.trim())
      cur = ''
      continue
    }
    cur += ch
  }
  out.push(cur.trim())
  return out
}
