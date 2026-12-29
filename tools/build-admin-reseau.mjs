#!/usr/bin/env node
/** Construit packs/admin-reseau.kam.json depuis les QCM d'exposé 2026. */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const aresDir = path.join(root, 'sources', 'ares')
const questionsDir = path.join(aresDir, 'questions')
const contenuPath = path.join(aresDir, 'contenu.json')
const banquePath = path.join(aresDir, 'banque-qcm-exposes-2026.md')

if (!fs.existsSync(contenuPath) || !fs.existsSync(questionsDir)) {
  console.error('sources/ares manquant')
  process.exit(1)
}

if (fs.existsSync(banquePath)) {
  const imported = spawnSync('python3', [path.join(root, 'tools', 'import-banque-qcm.py')], { stdio: 'inherit' })
  if (imported.status !== 0) process.exit(imported.status || 1)
}

const contenu = JSON.parse(fs.readFileSync(contenuPath, 'utf8'))

function sanitize(text) {
  if (typeof text !== 'string') return text
  return text.replace(/<([^<>]+)>/g, '($1)')
}

function slugSource(filename) {
  return filename.replace(/\.json$/, '')
}

function corrige(q) {
  if (q.corrige_statut) {
    return {
      statut: q.corrige_statut,
      justification: sanitize(q.corrige_justification || ''),
    }
  }
  return {
    statut: 'notes',
    justification: 'QCM d’exposé Administration Réseaux 2026.',
  }
}

function convertItem(q, sourceId) {
  const item = {
    id: q.id,
    type: q.type,
    theme: q.theme,
    source: sourceId,
    enonce: sanitize(q.enonce),
    corrige: corrige(q),
  }
  if (q.famille) item.famille = q.famille
  if (q.detail) item.detail = sanitize(q.detail)
  if (q.explication) item.explication = sanitize(q.explication)
  if (q.difficulte) item.difficulte = q.difficulte
  if (q.type === 'qcm') {
    item.choix = (q.choix || []).map(sanitize)
    item.reponses = q.reponses
  } else {
    throw new Error(`type non géré ${q.type} (${q.id})`)
  }
  return item
}

const themes = contenu.themes.map((theme) => ({
  id: theme.id,
  titre: theme.titre,
  parent: theme.parent ?? null,
  poids: theme.poids,
  icone: theme.icone,
  description: theme.description,
  categorie: theme.categorie,
}))

const sources = []
const items = []
const fiches = []

for (const file of fs.readdirSync(questionsDir).filter((name) => name.startsWith('expose-') && name.endsWith('.json')).sort()) {
  const data = JSON.parse(fs.readFileSync(path.join(questionsDir, file), 'utf8'))
  const sourceId = slugSource(file)
  const ids = data.questions.map((q) => q.id)
  sources.push({
    id: sourceId,
    categorie: 'expose',
    titre: data.titre,
    annee: data.annee,
    famille: data.famille,
    ordre_officiel: ids,
  })
  for (const q of data.questions) {
    items.push(convertItem(q, sourceId))
  }
  const bullets = data.questions
    .map((q) => (q.explication || '').replace(/^Explication\s*:\s*/i, '').trim())
    .filter(Boolean)
    .slice(0, 12)
  const theme = data.questions[0]?.theme || 'supervision'
  const body = [`# ${data.titre}`, '', ...bullets.map((b) => `- ${sanitize(b)}`), ''].join('\n')
  fiches.push({
    id: `fiche-${sourceId}`,
    titre: data.titre,
    theme,
    contenu: body,
    origine: { source: sourceId, pages: 'QCM exposé Administration Réseaux 2026' },
  })
}

const driveFiches = path.join(root, 'sources', 'drive', 'fiches')
if (fs.existsSync(driveFiches)) {
  for (const file of fs.readdirSync(driveFiches).filter((name) => name.endsWith('.md')).sort()) {
    const id = slugSource(file.replace(/\.md$/, ''))
    const contenuFiche = fs.readFileSync(path.join(driveFiches, file), 'utf8')
    const existing = fiches.findIndex((f) => f.id === id)
    const fiche = {
      id,
      titre: contenuFiche.split('\n')[0].replace(/^#\s*/, '') || id,
      theme: 'grafana',
      contenu: contenuFiche,
      origine: { source: 'drive', pages: file },
    }
    if (existing >= 0) fiches[existing] = fiche
    else fiches.push(fiche)
  }
}

if (items.length !== 318) {
  console.error(`Attendu 318 QCM d'exposé, obtenu ${items.length}`)
  process.exit(1)
}

const pack = {
  format: 'kam-pack',
  schemaVersion: 1,
  matiere: {
    id: 'admin-reseau',
    titre: 'Administration réseau',
    langue: 'fr',
    niveau: '4GI',
    description:
      'QCM des exposés Administration Réseaux 2026 (15 outils). Supervision, Sécurité/IDS et Identité/AAA.',
    credits: [
      'QCM des rapports d’exposé RESEAU_4GI_2026',
      'Banque extraite des QCM étudiants, 318 questions',
    ],
  },
  themes,
  sources,
  formats_examen: contenu.examens.map((ex) => ({
    id: ex.id,
    titre: ex.titre,
    questions: ex.questions,
    minutes: ex.minutes,
    types: ['qcm'],
    tirage: 'poids',
  })),
  bareme: {
    bonne: contenu.bareme.bonne,
    mauvaise: contenu.bareme.mauvaise,
    absente: contenu.bareme.absente,
  },
  fiches,
  glossaire: [
    {
      terme: 'Grafana',
      definition: 'Couche de visualisation et d’alerte ; ne collecte pas les métriques (exposé Drive).',
      fiche: 'fiche-expose-grafana',
    },
    {
      terme: 'Alloy',
      definition: 'Collecteur unifié Grafana qui remplace Promtail et les exporters séparés.',
      fiche: 'fiche-expose-grafana',
    },
    {
      terme: 'Node Exporter',
      definition: 'Expose les métriques d’un hôte Linux, port 9100 par défaut.',
      fiche: 'fiche-expose-grafana',
    },
  ],
  items,
}

const json = JSON.stringify(pack, null, 2) + '\n'
const outputs = [
  path.join(root, 'packs', 'admin-reseau.kam.json'),
  path.join(root, 'backend', 'src', 'main', 'resources', 'packs', 'admin-reseau.kam.json'),
  path.join(root, 'frontend', 'public', 'packs', 'admin-reseau.kam.json'),
]
for (const out of outputs) {
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, json)
  console.log(`wrote ${out} items=${items.length} fiches=${fiches.length} sources=${sources.length}`)
}
