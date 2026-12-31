const MOTION_KEY = 'kam-motion'
const SOUND_KEY = 'kam-sound'
const listeners = new Set()

export function motionChoice() {
  return localStorage.getItem(MOTION_KEY) === 'reduce' ? 'reduce' : 'full'
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false
  if (motionChoice() === 'reduce') return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function applyMotion(choice) {
  const mode = choice === 'reduce' ? 'reduce' : 'full'
  localStorage.setItem(MOTION_KEY, mode)
  const reduced = mode === 'reduce' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.documentElement.dataset.motion = reduced ? 'reduce' : 'full'
  listeners.forEach((fn) => fn())
}

export function watchMotion() {
  applyMotion(motionChoice())
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onChange = () => applyMotion(motionChoice())
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function onMotionChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function soundEnabled() {
  return localStorage.getItem(SOUND_KEY) === 'on'
}

export function setSoundEnabled(on) {
  localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
}
