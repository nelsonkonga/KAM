import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { useI18n } from './i18n.js'
import { prefersReducedMotion } from './motion.js'

const POOLS = {
  greetMorning: ['mascot.greet.morning.1', 'mascot.greet.morning.2', 'mascot.greet.morning.3'],
  greetAfternoon: ['mascot.greet.afternoon.1', 'mascot.greet.afternoon.2', 'mascot.greet.afternoon.3'],
  greetEvening: ['mascot.greet.evening.1', 'mascot.greet.evening.2', 'mascot.greet.evening.3'],
  streak: ['mascot.streak.1', 'mascot.streak.2', 'mascot.streak.3'],
  correct: ['mascot.correct.1', 'mascot.correct.2', 'mascot.correct.3', 'mascot.correct.4', 'mascot.correct.5'],
  wrong: ['mascot.wrong.1', 'mascot.wrong.2', 'mascot.wrong.3', 'mascot.wrong.4', 'mascot.wrong.5'],
  exam: ['mascot.exam.1', 'mascot.exam.2', 'mascot.exam.3'],
  empty: ['mascot.empty.1', 'mascot.empty.2', 'mascot.empty.3'],
  offline: ['mascot.offline.1', 'mascot.offline.2'],
  summary: ['mascot.summary.1', 'mascot.summary.2', 'mascot.summary.3'],
  onboard: ['mascot.onboard.1', 'mascot.onboard.2', 'mascot.onboard.3'],
  landing: ['mascot.landing.1', 'mascot.landing.2'],
  think: ['mascot.think.1', 'mascot.think.2'],
  sleep: ['mascot.sleep.1', 'mascot.sleep.2'],
  tour: ['mascot.tour.1'],
}

const lastPick = {}

export function greetKind(date = new Date()) {
  const h = date.getHours()
  if (h < 12) return 'greetMorning'
  if (h < 18) return 'greetAfternoon'
  return 'greetEvening'
}

export function pickLine(kind, t, vars) {
  const pool = POOLS[kind] || POOLS.empty
  let key = pool[Math.floor(Math.random() * pool.length)]
  if (pool.length > 1 && key === lastPick[kind]) {
    key = pool[(pool.indexOf(key) + 1) % pool.length]
  }
  lastPick[kind] = key
  return t(key, vars)
}

export function Mascot({ state = 'idle', size = 72, title }) {
  const reduced = prefersReducedMotion()
  const pose = reduced && (state === 'happy' || state === 'celebrate') ? 'happy' : state
  return (
    <span className={`mascot ${pose}${reduced ? ' still' : ''}`} style={{ width: size, height: size }} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} aria-label={title}>
      <svg viewBox="0 0 120 120" focusable="false">
        <ellipse cx="60" cy="110" rx="20" ry="4" fill="#1C1B19" opacity="0.08" />
        <g className="wing-l" style={{ transformOrigin: '32px 74px' }}>
          <ellipse cx="28" cy="74" rx="10" ry="16" fill="#F4F0E8" stroke="#1C1B19" strokeWidth="2.2" />
        </g>
        <g className="wing-r" style={{ transformOrigin: '88px 74px' }}>
          <ellipse cx="92" cy="74" rx="10" ry="16" fill="#F4F0E8" stroke="#1C1B19" strokeWidth="2.2" />
        </g>
        <g className="body">
          <ellipse cx="60" cy="72" rx="28" ry="30" fill="#FFFcf7" stroke="#1C1B19" strokeWidth="2.4" />
          <path className="crest" d="M60 18c2 8 8 10 8 10s-6-1-8 4c-2-5-8-4-8-4s6-2 8-10z" fill="#E07A2F" />
          <g className="eye" style={{ transformOrigin: '49px 52px' }}>
            <circle cx="49" cy="52" r="4.4" fill="#1C1B19" />
            <circle cx="50.4" cy="50.6" r="1.3" fill="#fff" />
            <rect className="lid" x="44" y="47" width="10" height="10" rx="5" fill="#FFFcf7" />
          </g>
          <g className="eye" style={{ transformOrigin: '71px 52px' }}>
            <circle cx="71" cy="52" r="4.4" fill="#1C1B19" />
            <circle cx="72.4" cy="50.6" r="1.3" fill="#fff" />
            <rect className="lid" x="66" y="47" width="10" height="10" rx="5" fill="#FFFcf7" />
          </g>
          <g className="glasses" fill="none" stroke="#1C1B19" strokeWidth="2.6">
            <circle cx="49" cy="52" r="10" />
            <circle cx="71" cy="52" r="10" />
            <path d="M59 52h2" />
            <path d="M39 52h-5" />
            <path d="M81 52h5" />
          </g>
          <path className="beak" d="M60 60 l6 5 h-12 z" fill="#E07A2F" />
          <path d="M50 100 v8 M46 108 h8 M70 100 v8 M66 108 h8" stroke="#E07A2F" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    </span>
  )
}

export function MascotBubble({ state = 'idle', kind, line, vars, size = 72, stack = false, speak = true }) {
  const { t } = useI18n()
  const [hidden, setHidden] = useState(false)
  const [text, setText] = useState('')
  const varsKey = JSON.stringify(vars || {})
  useEffect(() => {
    setHidden(false)
    if (!speak) { setText(''); return }
    setText(line || (kind ? pickLine(kind, t, vars) : ''))
  }, [kind, line, speak, varsKey, t])
  if (hidden && !speak) {
    return <Mascot state={state} size={size} />
  }
  return (
    <div className={`mascot-wrap${stack ? ' stack' : ''}`}>
      <Mascot state={state} size={size} />
      {speak && text && !hidden ? (
        <div className="bubble" role="status">
          <button type="button" className="dismiss" onClick={() => setHidden(true)} aria-label={t('mascot.dismiss')}>
            <X size={14} />
          </button>
          <p style={{ margin: 0, paddingRight: '1.1rem' }}>{text}</p>
        </div>
      ) : null}
    </div>
  )
}

export function Confetti({ on }) {
  const bits = useMemo(() => Array.from({ length: 10 }, (_, i) => i), [])
  if (!on || prefersReducedMotion()) return null
  return (
    <span className="confetti" aria-hidden="true">
      {bits.map((i) => (
        <i key={i} style={{ left: `${8 + i * 9}%`, top: '10%', animationDelay: `${i * 40}ms`, background: i % 2 ? '#2E7D4F' : '#D9622B' }} />
      ))}
    </span>
  )
}
