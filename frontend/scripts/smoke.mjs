import { chromium } from 'playwright-core'
import fs from 'node:fs'

const base = process.env.KAM_URL || 'http://127.0.0.1:4173/'
const out = '/tmp/kam-shots'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/local/bin/google-chrome',
  headless: true,
})
const problems = []

async function open(viewport, locale) {
  const context = await browser.newContext({ viewport, locale })
  const page = await context.newPage()
  page.on('pageerror', (error) => problems.push(String(error)))
  await page.goto(base, { waitUntil: 'networkidle' })
  return { context, page }
}

const desktop = await open({ width: 1280, height: 800 }, 'fr-FR')
await desktop.page.getByRole('heading', { name: 'Connexion' }).waitFor()
const src = await desktop.page.locator('img').first().getAttribute('src')
if (!src || src.startsWith('http')) problems.push(`image ${src}`)
await desktop.page.screenshot({ path: `${out}/login-fr-light.png`, fullPage: true })
await desktop.page.getByRole('link', { name: 'Créer un compte' }).click()
await desktop.page.getByRole('heading', { name: 'Créer un compte' }).waitFor()
await desktop.page.screenshot({ path: `${out}/register-fr.png`, fullPage: true })
await desktop.page.getByRole('link', { name: "J'ai déjà un compte" }).click()
await desktop.page.getByRole('link', { name: 'Mot de passe oublié' }).click()
await desktop.page.getByRole('heading', { name: 'Mot de passe oublié' }).waitFor()
await desktop.page.screenshot({ path: `${out}/forgot-fr.png`, fullPage: true })
await desktop.context.close()

const english = await open({ width: 1280, height: 800 }, 'en-US')
await english.page.evaluate(() => {
  localStorage.setItem('kam-lang', 'en')
  localStorage.setItem('kam-theme', 'dark')
})
await english.page.reload({ waitUntil: 'networkidle' })
await english.page.getByRole('heading', { name: 'Sign in' }).waitFor()
const theme = await english.page.evaluate(() => document.documentElement.dataset.theme)
if (theme !== 'dark') problems.push(`theme ${theme}`)
const lang = await english.page.evaluate(() => document.documentElement.lang)
if (lang !== 'en') problems.push(`lang ${lang}`)
await english.page.screenshot({ path: `${out}/login-en-dark.png`, fullPage: true })
await english.context.close()

const phone = await open({ width: 375, height: 812 }, 'fr-FR')
await phone.page.addInitScript(() => {
  localStorage.setItem('kam-lang', 'fr')
  localStorage.setItem('kam-theme', 'light')
})
await phone.page.reload({ waitUntil: 'networkidle' })
await phone.page.getByRole('heading', { name: 'Connexion' }).waitFor()
const email = phone.page.getByLabel('Adresse e-mail')
await email.focus()
const focused = await email.evaluate((node) => node === document.activeElement)
if (!focused) problems.push('email not focused')
await phone.page.screenshot({ path: `${out}/login-phone.png`, fullPage: true })
await phone.context.close()

await browser.close()
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('smoke ok')
