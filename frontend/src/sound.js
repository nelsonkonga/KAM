import { soundEnabled } from './motion.js'

let ctx = null

function audio() {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  return ctx
}

function tone(freq, duration, type, gainValue, delay = 0) {
  const ac = audio()
  if (!ac) return
  const start = ac.currentTime + delay
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain)
  gain.connect(ac.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

export function playSound(kind) {
  if (!soundEnabled()) return
  try {
    const ac = audio()
    if (ac && ac.state === 'suspended') ac.resume()
    if (kind === 'ok') {
      tone(660, 0.12, 'sine', 0.05)
      tone(880, 0.14, 'sine', 0.04, 0.08)
    } else if (kind === 'bad') {
      tone(220, 0.16, 'triangle', 0.04)
    } else if (kind === 'win') {
      tone(523, 0.1, 'sine', 0.045)
      tone(659, 0.1, 'sine', 0.04, 0.09)
      tone(784, 0.16, 'sine', 0.04, 0.18)
    }
  } catch {
    /* audio optional */
  }
}
