const listeners = new Set()
let deferred = null
let outcome = 'idle'

function notify() {
  listeners.forEach((fn) => fn())
}

export function watchInstall(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function installState() {
  if (isStandalone()) return 'installed'
  if (deferred) return 'ready'
  return outcome
}

export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches
    || window.matchMedia('(display-mode: window-controls-overlay)').matches
    || navigator.standalone === true
}

export function installKind() {
  const ua = navigator.userAgent
  if (/Firefox\//.test(ua) && !/Seamonkey/i.test(ua)) return 'firefox'
  if (/Edg\//.test(ua)) return 'edge'
  if (/Chrome\//.test(ua) || /Chromium\//.test(ua)) return 'chrome'
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return 'safari'
  return 'other'
}

export function registerShell() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null)
  return navigator.serviceWorker.register('/sw.js').catch(() => null)
}

export function listenInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event
    outcome = 'ready'
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    outcome = 'installed'
    notify()
  })
}

export async function promptInstall() {
  await registerShell()
  if (isStandalone()) {
    outcome = 'installed'
    notify()
    return 'installed'
  }
  if (!deferred) return 'unavailable'
  const event = deferred
  deferred = null
  event.prompt()
  const choice = await event.userChoice
  outcome = choice.outcome === 'accepted' ? 'installed' : 'dismissed'
  notify()
  return outcome
}
