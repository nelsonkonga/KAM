#!/usr/bin/env node
/** Construit packs/admin-reseau.kam.json depuis sources/ares (JSON AReS). */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const aresDir = path.join(root, 'sources', 'ares')
const questionsDir = path.join(aresDir, 'questions')
const contenuPath = path.join(aresDir, 'contenu.json')

if (!fs.existsSync(contenuPath) || !fs.existsSync(questionsDir)) {
  console.error('sources/ares manquant')
  process.exit(1)
}

const contenu = JSON.parse(fs.readFileSync(contenuPath, 'utf8'))

function sanitize(text) {
  if (typeof text !== 'string') return text
  return text.replace(/<([^<>]+)>/g, '($1)')
}

function slugSource(filename) {
  return filename.replace(/\.json$/, '')
}

function corrige(q, categorie) {
  if (q.prudence) {
    return { statut: 'discute', justification: sanitize(q.prudence) }
  }
  if (categorie === 'annale') {
    return {
      statut: 'notes',
      justification: 'Clé reprise d’AReS (notes d’étudiants / transcription). Pas de corrigé officiel enseignant dans Drive.',
    }
  }
  return {
    statut: 'notes',
    justification: 'QCM d’exposé ou de cours, corrigé d’AReS (notes), recoupé avec le QCM Drive pour Grafana.',
  }
}

function criteresFrom(reponse) {
  const lines = String(reponse || '')
    .split('\n')
    .map((line) => line.replace(/^[\s•\-\d.]+/, '').trim())
    .filter((line) => line.length > 8)
  if (lines.length >= 2) return lines.slice(0, 4).map((line) => line.slice(0, 120))
  const bits = String(reponse || '')
    .split(/[.!?]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8)
  return (bits.length ? bits : ['Éléments du modèle de réponse AReS']).slice(0, 4).map((s) => s.slice(0, 120))
}

function convertItem(q, sourceId, categorie) {
  const item = {
    id: q.id,
    type: q.type,
    theme: q.theme,
    source: sourceId,
    enonce: sanitize(q.enonce),
    corrige: corrige(q, categorie),
  }
  if (q.detail) item.detail = sanitize(q.detail)
  if (q.explication) item.explication = sanitize(q.explication)
  if (q.type === 'qcm') {
    item.choix = (q.choix || []).map(sanitize)
    item.reponses = q.reponses
  } else if (q.type === 'ouverte') {
    item.reponse_modele = sanitize(q.reponse || q.explication || '')
    item.criteres = criteresFrom(q.reponse || q.explication || '')
  } else {
    throw new Error(`type non géré ${q.type} (${q.id})`)
  }
  return item
}

const themes = contenu.themes.map((theme) => ({
  id: theme.id,
  titre: theme.titre,
  parent: null,
  poids: theme.poids,
  icone: theme.icone,
  description: theme.description,
}))

const sources = []
const items = []
const fiches = []

for (const file of fs.readdirSync(questionsDir).filter((name) => name.endsWith('.json')).sort()) {
  const data = JSON.parse(fs.readFileSync(path.join(questionsDir, file), 'utf8'))
  const sourceId = slugSource(file)
  const ids = data.questions.map((q) => q.id)
  sources.push({
    id: sourceId,
    categorie: data.categorie,
    titre: data.titre,
    annee: data.annee,
    ordre_officiel: ids,
  })
  for (const q of data.questions) {
    items.push(convertItem(q, sourceId, data.categorie))
  }
  if (data.categorie === 'expose') {
    const bullets = data.questions
      .map((q) => (q.explication || '').replace(/^Explication\s*:\s*/i, '').trim())
      .filter(Boolean)
      .slice(0, 12)
    const theme = data.questions[0]?.theme || 'reseau'
    const body = [`# ${data.titre}`, '', ...bullets.map((b) => `- ${sanitize(b)}`), ''].join('\n')
    fiches.push({
      id: `fiche-${sourceId}`,
      titre: data.titre,
      theme,
      contenu: body,
      origine: { source: sourceId, pages: 'QCM exposé (AReS + Drive RESEAU_4GI_2026)' },
    })
  }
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
      'Pack construit depuis AReS/assets/questions et contenu.json, recoupé avec RESEAU_4GI_2026 (QCM Grafana identique). Corrigés en notes ou discute, jamais officiel enseignant.',
    credits: [
      'Questions réunies à l’origine dans AReS (Dominique BRIA), réutilisation autorisée',
      'QCM et exposés RESEAU_4GI_2026 (Drive)',
      'Anciens sujets AdminRéseau 2019, 2022, 2024, 2025 (scans PNG)',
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
  glossaire: [],
  items,
}

const out = path.join(root, 'packs', 'admin-reseau.kam.json')
fs.writeFileSync(out, JSON.stringify(pack, null, 2) + '\n')
console.log(`wrote ${out} items=${items.length} fiches=${fiches.length} sources=${sources.length}`)
