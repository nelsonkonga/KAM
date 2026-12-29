import test from 'node:test'
import assert from 'node:assert/strict'
import { exposeTitle, paperMinutes, presentPack, papersByYear, toolThemes } from './packView.js'

test('expose titles drop the Exposé prefix and become themes', () => {
  const pack = presentPack({
    themes: [{ id: 'supervision', titre: 'Supervision', poids: 1, description: 'NOC' }],
    sources: [
      { id: 'expose-grafana', categorie: 'expose', titre: 'Exposé Grafana', annee: 2026, famille: 'supervision', ordre_officiel: ['grafana-01'] },
      { id: 'annales-sn-2024', categorie: 'annale', titre: 'SN 2024', annee: 2024, ordre_officiel: ['a'] },
    ],
    items: [
      { id: 'grafana-01', theme: 'supervision', source: 'expose-grafana', explication: 'Grafana affiche, il ne collecte pas.' },
      { id: 'a', theme: 'supervision', source: 'annales-sn-2024' },
    ],
    fiches: [{ id: 'fiche-expose-grafana', titre: 'Exposé Grafana', contenu: '# Exposé Grafana\n\n', origine: { source: 'expose-grafana' } }],
  })
  assert.equal(exposeTitle({ titre: 'Exposé Grafana' }), 'Grafana')
  assert.ok(pack.themes.some((theme) => theme.id === 'grafana' && theme.titre === 'Grafana' && theme.description.includes('Grafana')))
  assert.equal(pack.items.find((item) => item.id === 'grafana-01').theme, 'grafana')
  assert.deepEqual(pack.themes.find((theme) => theme.id === 'grafana').sources, ['expose-grafana'])
  assert.ok(pack.fiches[0].contenu.includes('Grafana affiche'))
  const years = papersByYear(pack)
  assert.equal(years[0].year, 2024)
  assert.equal(paperMinutes({ id: 'annales-sn-2022' }, []), 180)
})

test('un pack d exposés garde les thèmes outil et les familles', () => {
  const pack = presentPack({
    themes: [
      { id: 'supervision', titre: 'Supervision', poids: 1, parent: null, categorie: 'famille' },
      { id: 'grafana', titre: 'Grafana', poids: 20, parent: 'supervision', categorie: 'expose' },
    ],
    sources: [{ id: 'expose-grafana', categorie: 'expose', titre: 'Exposé Grafana', famille: 'supervision', ordre_officiel: ['grafana-01'] }],
    items: [{ id: 'grafana-01', theme: 'grafana', famille: 'supervision', source: 'expose-grafana', choix: ['a', 'b'], reponses: [0] }],
    fiches: [],
  })
  assert.equal(pack.items[0].theme, 'grafana')
  assert.equal(toolThemes(pack, 'supervision')[0].id, 'grafana')
})
