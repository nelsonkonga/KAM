import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { validatePack } from './validatePack.js'
import { presentPack, familyThemes, toolThemes } from '../packView.js'

const pack = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../../../packs/admin-reseau.kam.json'), 'utf8'))

test('le pack Administration réseau ne contient que les 318 QCM d exposé', () => {
  const report = validatePack(pack)
  assert.equal(report.ok, true, JSON.stringify(report.issues))
  assert.equal(pack.items.length, 318)
  assert.ok(pack.items.every((item) => item.type === 'qcm'))
  assert.ok(pack.sources.every((source) => source.categorie === 'expose'))
  const byTheme = {}
  for (const item of pack.items) byTheme[item.theme] = (byTheme[item.theme] || 0) + 1
  assert.deepEqual(byTheme, {
    grafana: 20, netdata: 20, munin: 20, prtg: 20, graylog: 18, gnmic: 20,
    snort: 20, suricata: 20, redborder: 20, openvas: 20, pfsense: 40,
    keycloak: 20, auth0: 20, freeradius: 20, openldap: 20,
  })
  assert.equal(pack.items.filter((item) => item.reponses.length > 1).length, 11)
  const flagged = pack.items.filter((item) => item.corrige.statut === 'discute').map((item) => item.id).sort()
  assert.deepEqual(flagged, ['freeradius-19', 'keycloak-14', 'openldap-02', 'openldap-03', 'openldap-09', 'openldap-10', 'openldap-11', 'openldap-19'])
  const view = presentPack(pack)
  assert.equal(familyThemes(view).length, 3)
  assert.equal(toolThemes(view).length, 15)
})
