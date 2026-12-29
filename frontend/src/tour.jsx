import { useEffect, useLayoutEffect, useState } from 'react'
import { useI18n } from './i18n.js'
import { Button } from './ui.jsx'

const STORAGE = 'kam-tour'

export const TOUR_STEPS = [
  { target: '[data-tour="nav"]', title: 'tour.nav.title', body: 'tour.nav.body' },
  { target: '[data-tour="home"]', title: 'tour.home.title', body: 'tour.home.body' },
  { target: '[data-tour="revise"]', title: 'tour.revise.title', body: 'tour.revise.body' },
  { target: '[data-tour="agenda"]', title: 'tour.agenda.title', body: 'tour.agenda.body' },
  { target: '[data-tour="inbox"]', title: 'tour.inbox.title', body: 'tour.inbox.body' },
  { target: '[data-tour="more"]', title: 'tour.more.title', body: 'tour.more.body' },
  { target: '[data-tour="lang"]', title: 'tour.lang.title', body: 'tour.lang.body' },
  { target: '[data-tour="theme"]', title: 'tour.theme.title', body: 'tour.theme.body' },
  { target: '[data-tour="profile"]', title: 'tour.profile.title', body: 'tour.profile.body' },
]

export function tourDone() {
  return localStorage.getItem(STORAGE) === '1'
}

export function markTourDone() {
  localStorage.setItem(STORAGE, '1')
  localStorage.setItem('kam-seen', '1')
}

export function GuidedTour({ active, onDone }) {
  const { t } = useI18n()
  const [index, setIndex] = useState(0)
  const [box, setBox] = useState(null)

  const step = TOUR_STEPS[index]

  useLayoutEffect(() => {
    if (!active || !step) return undefined
    function measure() {
      const node = document.querySelector(step.target)
      if (!node) {
        setBox(null)
        return
      }
      node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      const rect = node.getBoundingClientRect()
      setBox({
        top: Math.max(8, rect.top - 8),
        left: Math.max(8, rect.left - 8),
        width: rect.width + 16,
        height: rect.height + 16,
      })
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [active, step])

  useEffect(() => {
    if (!active) return undefined
    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        finish()
      }
      if (event.key === 'Enter' || event.key === ' ') {
        const tag = event.target?.tagName
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT') return
        event.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, index])

  function finish() {
    markTourDone()
    onDone()
  }

  function next() {
    if (index + 1 >= TOUR_STEPS.length) finish()
    else setIndex((n) => n + 1)
  }

  if (!active || !step) return null

  const last = index + 1 === TOUR_STEPS.length
  const panelLeft = box ? Math.min(window.innerWidth - 360, Math.max(16, box.left)) : 16
  const below = box ? box.top + box.height + 12 : 80
  const panelTop = box && below + 210 > window.innerHeight
    ? Math.max(16, box.top - 210)
    : Math.min(window.innerHeight - 220, below)

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tour-veil" style={box ? { background: 'transparent' } : undefined} />
      {box ? (
        <div
          className="tour-spot"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      ) : null}
      <div className="tour-card" style={{ top: panelTop, left: panelLeft }}>
        <p className="eyebrow">{t('tour.progress', { current: String(index + 1), total: String(TOUR_STEPS.length) })}</p>
        <h2 id="tour-title">{t(step.title)}</h2>
        <p>{t(step.body)}</p>
        <div className="actions">
          <Button type="button" variant="ghost" onClick={finish}>{t('tour.skip')}</Button>
          <Button type="button" onClick={next}>{last ? t('tour.done') : t('tour.next')}</Button>
        </div>
      </div>
    </div>
  )
}
