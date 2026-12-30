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
        <ellipse cx="60" cy="108" rx="22" ry="5" fill="currentColor" opacity="0.08" />
        <g className="wing-l" style={{ transformOrigin: '34px 70px' }}>
          <ellipse cx="30" cy="72" rx="12" ry="18" fill="#F4C27A" />
        </g>
        <g className="wing-r" style={{ transformOrigin: '86px 70px' }}>
          <ellipse cx="90" cy="72" rx="12" ry="18" fill="#F4C27A" />
        </g>
        <g className="body">
          <ellipse cx="60" cy="70" rx="30" ry="32" fill="#F6B24A" />
          <ellipse cx="60" cy="78" rx="20" ry="18" fill="#FFE7B8" />
          <circle cx="60" cy="46" r="24" fill="#F6B24A" />
          <g className="eye" style={{ transformOrigin: '50px 46px' }}>
            <circle cx="50" cy="46" r="5.2" fill="#1C1B19" />
            <circle cx="51.6" cy="44.4" r="1.5" fill="#fff" />
            <rect className="lid" x="44.5" y="40.5" width="11" height="11" rx="5" fill="#F6B24A" opacity="0" />
          </g>
          <g className="eye" style={{ transformOrigin: '70px 46px' }}>
            <circle cx="70" cy="46" r="5.2" fill="#1C1B19" />
            <circle cx="71.6" cy="44.4" r="1.5" fill="#fff" />
            <rect className="lid" x="64.5" y="40.5" width="11" height="11" rx="5" fill="#F6B24A" opacity="0" />
          </g>
          <g className="glasses" fill="none" stroke="#1C1B19" strokeWidth="2.4">
            <circle cx="50" cy="46" r="9.2" />
            <circle cx="70" cy="46" r="9.2" />
            <path d="M59.2 46h1.6" />
            <path d="M40.8 46H36" />
            <path d="M79.2 46H84" />
          </g>
          <path className="beak" d="M60 52 l7 6 h-14 z" fill="#E07A2F" />
          <path d="M52 96 l-4 8 M68 96 l4 8" stroke="#E07A2F" strokeWidth="3" strokeLinecap="round" />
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
