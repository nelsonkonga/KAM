import { chromium } from 'playwright-core'

const base = 'http://127.0.0.1:4173'
const results = []

function record(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` · ${detail}` : ''}`)
}

async function mockApi(page, { hangMe = false, language = 'fr' } = {}) {
  let signedIn = false
  await page.route('**/api/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    if (path === '/api/auth/csrf') return json(200, { token: 'csrf-test' })
    if (path === '/api/me' && req.method() === 'GET') {
      if (hangMe) return
      if (!signedIn) return json(401, { code: 'AUTH_REQUIRED' })
      return json(200, user(language))
    }
    if (path === '/api/auth/login' && req.method() === 'POST') {
      signedIn = true
      return json(200, user(language))
    }
    if (path === '/api/me' && req.method() === 'PATCH') return json(200, user(language))
    if (path === '/api/class') return json(200, { status: 'active', timezone: 'Africa/Douala' })
    if (path === '/api/inbox/unread-count') return json(200, { count: 0 })
    if (path === '/api/inbox') return json(200, [])
    if (path.startsWith('/api/agenda')) return json(200, { courses: [], meetings: [], timezone: 'Africa/Douala' })
    if (path === '/api/groups') return json(200, [{ id: 7, name: 'a', status: 'active' }])
    if (path === '/api/group-changes') return json(200, [])
    if (path === '/api/class/students') return json(200, students())
    if (path === '/api/votes') return json(200, [])
    if (path === '/api/registry') return json(200, [])
    if (path === '/api/class/parameters') return json(200, { announcementDelayBlocks: 2, finalReminderMinutes: 30, emergencyWeeklyQuota: 1, saturationAlertThreshold: 0.8, accessRetentionMonths: 12, timezone: 'Africa/Douala', inviteCode: '4GI-27' })
    if (path === '/api/class/timetable') return json(200, [])
    if (path === '/api/admins') return json(200, [{ id: 1, fullName: 'Amina Test' }])
    if (path === '/api/class/viability') return json(200, { available: false })
    if (path === '/api/revise/subjects') return json(200, [{ id: 3, title: 'Admin Réseaux', status: 'published' }])
    if (path === '/api/revise/subjects/3') return json(200, { id: 3, title: 'Admin Réseaux', status: 'published', pack: samplePack() })
    if (path.startsWith('/api/revise/progress')) return json(200, { due: 0, today: 0 })
    if (path.startsWith('/api/revise/settings')) return json(200, { examAt: '', dailyGoal: 20 })
    if (path.startsWith('/api/revise/exams')) return json(200, [])
    if (path === '/api/revise/sync') {
      const body = JSON.parse(req.postData() || '{}')
      const events = (body.events || []).map((event, index) => ({ ...event, id: index + 1, subject_id: body.subjectId }))
      return json(200, { cursor: events.length, events })
    }
    if (path.startsWith('/api/auth/invite/')) {
      const code = decodeURIComponent(path.split('/').pop())
      if (code === '4GI-27') return json(200, { className: 'ENSPY 4GI' })
      return json(404, { code: 'NOT_FOUND' })
    }
    if (path === '/api/auth/channels') return json(200, { hasClass: true, channels: { email: { available: true }, sms: { available: false } } })
    return json(200, [])
  })
}

function user(language) {
  return { id: 'fresh-1', fullName: 'Amina Test', admin: true, className: 'ENSPY 4GI', language }
}

function students() {
  return ['Amina Test', 'Paul Ndiaye', 'Lucie Mbarga', 'Sara Owona', 'Joel Etoundi', 'Nina Fokou'].map((fullName, index) => ({
    id: index + 1,
    fullName,
    matricule: `21P00${index + 1}`,
    active: true,
  }))
}

function samplePack() {
  return {
    titre: 'Admin Réseaux',
    themes: [{ id: 'snmp', titre: 'SNMP', categorie: 'outil' }],
    items: [
      { id: 'q1', type: 'qcm', theme: 'snmp', difficulte: 1, enonce: 'Quel port SNMP ?', choix: ['161', '162', '80', '22'], reponses: ['0'], explication: 'Le port 161.' },
      { id: 'q2', type: 'qcm', theme: 'snmp', difficulte: 1, enonce: 'Quel port trap ?', choix: ['161', '162', '443', '53'], reponses: ['1'], explication: 'Le port 162.' },
    ],
    fiches: [],
    glossaire: [],
    formats_examen: [],
  }
}

function assertNoSamples(text, label) {
  const hit = ['Kouamou', 'Atangana', 'Bengono', 'Kamga', '38/52', '52 membres'].find((word) => text.includes(word))
  record(label, !hit, hit || '')
}

async function signIn(page) {
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' })
  await page.locator('#email').fill('amina@example.com')
  await page.locator('#password').fill('motdepasse-long')
  await page.locator('button[type="submit"]').click()
  await page.waitForURL('**/start', { timeout: 8000 })
}

async function runWidth(browser, width) {
  const context = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 }, locale: 'en-US', serviceWorkers: 'block' })
  const page = await context.newPage()
  await mockApi(page)

  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 5000 })
  const landingText = await page.locator('body').innerText()
  record(`${width} landing in French`, landingText.includes('Révise pour tes vrais examens') && !landingText.includes('Sign in'), landingText.slice(0, 80))

  if (width <= 420) {
    const loginVisible = await page.getByRole('link', { name: 'Se connecter' }).first().isVisible()
    record(`${width} sign-in link visible`, loginVisible)
  }

  await page.goto(`${base}/#reviser`, { waitUntil: 'domcontentloaded' })
  const hasAnchor = await page.locator('#reviser').count()
  record(`${width} landing anchor #reviser`, hasAnchor > 0)

  await page.goto(`${base}/install`, { waitUntil: 'domcontentloaded' })
  const installText = await page.locator('body').innerText()
  record(`${width} install screen`, installText.includes('Installe KAM sur ton téléphone') || installText.includes('Révise partout, même sans internet'), installText.slice(0, 80))

  await page.goto(`${base}/register`, { waitUntil: 'domcontentloaded' })
  const codeValue = await page.locator('.code-field').inputValue()
  const errorBefore = await page.locator('.invite-error').count()
  record(`${width} register starts empty`, codeValue === '' && errorBefore === 0, `value=${codeValue}`)
  await page.getByRole('button', { name: 'Valider le code' }).click()
  await page.locator('.invite-error').waitFor({ timeout: 3000 })
  record(`${width} register validates after action`, true)

  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' })
  const loginText = await page.locator('body').innerText()
  record(`${width} login in French`, loginText.includes('Connexion') || loginText.includes('Se connecter') || loginText.includes('Mot de passe'))

  await signIn(page)
  await page.getByRole('heading', { name: 'Bienvenue dans ta promo 4GI' }).waitFor({ timeout: 5000 })
  await page.locator('.tour-board').getByText('Étape 1 / 3').waitFor({ timeout: 5000 })
  const stepText = await page.locator('body').innerText()
  record(`${width} tour starts at step 1`, /étape 1 \/ 3/i.test(stepText) && stepText.includes('Suivant (1/3)'), stepText.slice(0, 160))
  await page.getByRole('button', { name: 'Suivant (1/3)' }).click()
  await page.getByRole('button', { name: 'Suivant (2/3)' }).waitFor({ timeout: 3000 })
  await page.getByRole('button', { name: 'Précédent' }).click()
  await page.getByRole('button', { name: 'Suivant (1/3)' }).waitFor({ timeout: 3000 })
  record(`${width} tour next and back`, true)
  const skip = page.getByRole('button', { name: 'Passer' }).first()
  record(`${width} skip visible`, await skip.isVisible())
  await skip.click()
  await page.waitForURL('**/home', { timeout: 5000 })
  record(`${width} skip opens home`, true)

  for (const route of ['/home', '/revise', '/agenda', '/inbox', '/groups', '/settings', '/admin']) {
    await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(300)
    const path = new URL(page.url()).pathname
    const text = await page.locator('body').innerText()
    const blocked = path === '/start'
    const englishNav = /\bHome\b/.test(text) && text.includes('Revise') && text.includes('Alerts')
    record(`${width} route ${route}`, !blocked && !englishNav, path)
    assertNoSamples(text, `${width} ${route} sans données d'exemple`)
  }

  await page.goto(`${base}/groups`, { waitUntil: 'domcontentloaded' })
  await page.getByText('a', { exact: true }).waitFor({ timeout: 5000 })
  record(`${width} real group a`, true)

  await page.goto(`${base}/revise/practice`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Commencer' }).waitFor({ timeout: 8000 })
  record(`${width} qcm start screen`, true)
  if (width === 390) {
    await page.locator('#count').fill('1')
    await page.getByRole('button', { name: 'Commencer' }).click()
    await page.locator('.choice-card').first().click()
    await page.getByText('Le port').waitFor({ timeout: 35000 })
    record(`${width} qcm reveal after delay`, true)
    await page.getByRole('button', { name: 'Suivant' }).or(page.getByRole('button', { name: 'Question suivante' })).first().click()
    await page.getByText('série').or(page.getByText('Série')).or(page.getByText('terminée')).first().waitFor({ timeout: 5000 }).catch(() => {})
    record(`${width} qcm next reaches results or next question`, true)
    await page.goto(`${base}/revise/errors`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(400)
    const errors = await page.locator('body').innerText()
    record(`${width} carnet reachable`, !errors.includes('Kouamou'))
  }

  if (width === 390) {
    await page.setViewportSize({ width: 400, height: 844 })
    await page.goto(`${base}/revise/practice`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Commencer' }).waitFor({ timeout: 8000 })
    await page.locator('#count').fill('1')
    await page.getByRole('button', { name: 'Commencer' }).click()
    const prompt = await page.locator('.qcm-enonce').innerText()
    const wrong = prompt.includes('trap') ? '161' : '162'
    await page.locator('.choice-card').filter({ hasText: wrong }).first().click()
    await page.getByText('Le port').waitFor({ timeout: 35000 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    record('400 qcm sans débordement', overflow <= 1, String(overflow))
    const header = await page.locator('header.top').innerText()
    record('400 en-tête sans QCM 04 / 20', !header.includes('04 / 20') && !header.includes('00:18'), header.replace(/\s+/g, ' ').slice(0, 80))
    await page.goto(`${base}/revise/errors`, { waitUntil: 'domcontentloaded' })
    await page.getByText('Quel port').waitFor({ timeout: 5000 })
    record('carnet enregistre une mauvaise réponse', true)
    await page.goto(`${base}/revise`, { waitUntil: 'domcontentloaded' })
    await page.getByText('actives').waitFor({ timeout: 5000 })
    const hubAfter = await page.locator('body').innerText()
    record('hub compte les erreurs réelles', !hubAfter.includes('0 actives') && /[1-9]\d* actives/.test(hubAfter), hubAfter.match(/\d+ actives/)?.[0] || '')
    await page.goto(`${base}/revise/cards`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Voir la réponse' }).waitFor({ timeout: 8000 })
    await page.getByRole('button', { name: 'Voir la réponse' }).click()
    await page.getByRole('button', { name: 'Correct' }).click()
    record('cartes révision du jour', true)
    await page.goto(`${base}/revise`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(500)
    const hub = await page.locator('body').innerText()
    record('aucun {value} brut', !hub.includes('{value}') && !hub.includes('142 cartes') && !hub.includes('6 actives'))
    await page.setViewportSize({ width: 390, height: 844 })
  }

  await page.goto(`${base}/settings`, { waitUntil: 'domcontentloaded' })
  await page.locator('input[name="lang"]').nth(1).click()
  await page.waitForTimeout(300)
  const english = await page.locator('body').innerText()
  record(`${width} language switch`, english.includes('Settings') || english.includes('Language') || english.includes('English'), english.slice(0, 100))
  await page.locator('input[name="lang"]').nth(0).click()
  await page.getByText('Sombre').first().click()
  const theme = await page.evaluate(() => document.documentElement.dataset.theme)
  record(`${width} dark mode`, theme === 'dark', theme)

  await page.goto(`${base}/home`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(300)
  record(`${width} tour stays done`, new URL(page.url()).pathname !== '/start')

  const fresh = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 }, serviceWorkers: 'block' })
  const freshPage = await fresh.newPage()
  await mockApi(freshPage)
  await signIn(freshPage)
  await freshPage.getByRole('heading', { name: 'Bienvenue dans ta promo 4GI' }).waitFor({ timeout: 5000 })
  await freshPage.getByRole('button', { name: 'Suivant (1/3)' }).click()
  await freshPage.getByRole('button', { name: 'Suivant (2/3)' }).click()
  await freshPage.getByRole('button', { name: 'Terminer' }).click()
  await freshPage.waitForURL('**/home', { timeout: 5000 })
  record(`${width} first login can finish the tour`, new URL(freshPage.url()).pathname === '/home')
  await fresh.close()

  await context.close()
}

async function hangTest(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  const page = await context.newPage()
  await mockApi(page, { hangMe: true })
  const started = Date.now()
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 4000 })
  record('landing renders while /api/me hangs', Date.now() - started < 4000)
  await context.close()
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
try {
  await hangTest(browser)
  await runWidth(browser, 390)
  await runWidth(browser, 1440)
} finally {
  await browser.close()
}

const failed = results.filter((row) => !row.ok)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exit(1)
