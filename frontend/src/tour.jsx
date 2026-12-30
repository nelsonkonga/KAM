import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from './i18n.js'
import { navigate } from './nav.js'
import { Button } from './ui.jsx'
import { MascotBubble } from './mascot.jsx'

export function tourKey(userId) {
  return `kam-tour-${userId || 'anon'}`
}

export function tourDone(userId) {
  try {
    return localStorage.getItem(tourKey(userId)) === '1'
  } catch {
    return true
  }
}

export function markTourDone(userId) {
  try {
    localStorage.setItem(tourKey(userId), '1')
    localStorage.setItem(`kam-onboard-${userId || 'anon'}`, '1')
    localStorage.setItem('kam-seen', '1')
  } catch {
    /* storage unavailable: do not block the app */
  }
}

export function tourState(userId) {
  try {
    const onboard = localStorage.getItem(`kam-onboard-${userId}`)
    const seen = localStorage.getItem('kam-seen')
    const tour = localStorage.getItem(tourKey(userId))
    if (onboard === '1' || seen === '1' || tour === '1') return 'done'
    if (onboard == null && seen == null && tour == null) return 'fresh'
    return 'unknown'
  } catch {
    return 'unknown'
  }
}

export function resetTour(userId) {
  localStorage.removeItem(tourKey(userId))
}

function stepsFor(user) {
  const steps = [
    { target: '[data-tour="nav"]', route: '/home', title: 'tour.nav.title', body: 'tour.nav.body' },
    { target: '[data-tour="due"]', route: '/home', title: 'tour.due.title', body: 'tour.due.body' },
    { target: '[data-tour="qcm"]', route: '/revise', title: 'tour.qcm.title', body: 'tour.qcm.body' },
    { target: '[data-tour="agenda"]', route: '/agenda', title: 'tour.agenda.title', body: 'tour.agenda.body' },
    { target: '[data-tour="inbox"]', route: '/inbox', title: 'tour.alerts.title', body: 'tour.alerts.body' },
    { target: '[data-tour="groups"]', route: '/groups', title: 'tour.groups.title', body: 'tour.groups.body' },
    { target: '[data-tour="offline"]', route: '/settings', title: 'tour.offline.title', body: 'tour.offline.body' },
    { target: '[data-tour="feedback"]', route: '/settings', title: 'tour.feedback.title', body: 'tour.feedback.body' },
    { target: '[data-tour="settings"]', route: '/settings', title: 'tour.settings.title', body: 'tour.settings.body' },
  ]
  if (user?.admin) {
    steps.push({ target: '[data-tour="admin"]', route: '/admin', title: 'tour.admin.title', body: 'tour.admin.body' })
  }
  return steps
}

export function GuidedTour({ active, user, onDone }) {
  const { t } = useI18n()
  const steps = stepsFor(user)
  const [index, setIndex] = useState(0)
  const [box, setBox] = useState(null)
  const cardRef = useRef(null)
  const step = steps[index]
  const route = step?.route
  const target = step?.target

  useEffect(() => {
    if (!active) setIndex(0)
  }, [active])

  useEffect(() => {
    if (!active || !step) return undefined
    navigate(route)
    const timer = window.setTimeout(() => {}, 80)
    return () => window.clearTimeout(timer)
  }, [active, index, route])

  useLayoutEffect(() => {
    if (!active || !step) return undefined
    function measure() {
      const node = document.querySelector(target) || document.querySelector('[data-tour="nav"]')
      if (!node) {
        setBox(null)
        return
      }
      const rect = node.getBoundingClientRect()
      setBox({
        top: Math.max(8, rect.top - 8),
        left: Math.max(8, rect.left - 8),
        width: Math.min(window.innerWidth - 16, rect.width + 16),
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
  }, [active, target, index])

  useEffect(() => {
    if (!active) return undefined
    const card = cardRef.current
    const focusables = () => [...(card?.querySelectorAll('button, a, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') || [])]
    const first = focusables()[0]
    first?.focus()
    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        finish()
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        next()
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        prev()
      }
      if (event.key === 'Tab') {
        const list = focusables()
        if (!list.length) return
        const i = list.indexOf(document.activeElement)
        if (event.shiftKey && (i <= 0)) {
          event.preventDefault()
          list[list.length - 1].focus()
        } else if (!event.shiftKey && i === list.length - 1) {
          event.preventDefault()
          list[0].focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, index])

  function finish() {
    markTourDone(user?.id)
    onDone()
    navigate('/home')
  }

  function next() {
    if (index + 1 >= steps.length) finish()
    else setIndex((n) => n + 1)
  }

  function prev() {
    setIndex((n) => Math.max(0, n - 1))
  }

  if (!active || !step) return null

  const last = index + 1 === steps.length
  const panelLeft = box ? Math.min(window.innerWidth - 340, Math.max(12, box.left)) : 12
  const below = box ? box.top + box.height + 12 : 80
  const rawTop = box && below + 260 > window.innerHeight
    ? Math.max(12, box.top - 260)
    : below
  const panelTop = Math.max(12, Math.min(window.innerHeight - 280, rawTop))

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tour-veil" />
      {box ? <div className="tour-spot" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} /> : null}
      <div className="tour-card" ref={cardRef} style={{ top: panelTop, left: Math.max(12, panelLeft) }}>
        <MascotBubble state="point" kind="tour" size={56} line={t(step.body)} />
        <p className="eyebrow">{t('tour.counter', { current: String(index + 1), total: String(steps.length) })}</p>
        <h2 id="tour-title">{t(step.title)}</h2>
        <div className="actions">
          <Button type="button" variant="ghost" onClick={finish}>{t('tour.skip')}</Button>
          <Button type="button" variant="ghost" onClick={prev} disabled={index === 0}>{t('tour.prev')}</Button>
          <Button type="button" onClick={next}>{last ? t('tour.done') : t('tour.next')}</Button>
        </div>
      </div>
    </div>
  )
}

function measure() {}
