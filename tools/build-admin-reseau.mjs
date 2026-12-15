#!/usr/bin/env node
/** Construit admin-reseau.kam.json depuis les sources locales. Les dossiers Drive sont absents de cet environnement. */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const sources = [
  path.join(root, 'AReS'),
  path.join(root, 'RESEAU_4GI_2026'),
  path.join(root, 'Ancien sujets AdminReseau'),
]
const present = sources.filter((dir) => fs.existsSync(dir))
const pack = {
  format: 'kam-pack',
  schemaVersion: 1,
  matiere: {
    id: 'admin-reseau',
    titre: 'Administration réseau',
    langue: 'fr',
    niveau: '4GI',
    description: 'Pack vide en attendant les dossiers sources (Drive).',
    credits: ['Questions réunies à l\'origine dans AReS (Dominique BRIA)'],
  },
  themes: [],
  sources: [],
  formats_examen: [
    { id: 'sn', titre: 'SN', questions: 20, minutes: 30, types: ['qcm'], tirage: 'poids' },
    { id: 'cc', titre: 'CC', questions: 40, minutes: 60, types: ['qcm'], tirage: 'poids' },
  ],
  bareme: { bonne: 0.5, mauvaise: -1, absente: 0 },
  fiches: [],
  glossaire: [],
  items: [],
}
const out = path.join(root, 'packs', 'admin-reseau.kam.json')
fs.writeFileSync(out, JSON.stringify(pack, null, 2) + '\n')
console.log(`wrote ${out}; sources present: ${present.join(', ') || '(none)'}`)
