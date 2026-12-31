import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { countdown, examBadge, formatWhen } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { isStandalone, promptInstall } from '../install.js'
import { collapseInbox } from '../inboxView.js'
import { MEETING_THUMBS } from '../photos.js'
import { Empty, Notice, Photo, Skeleton } from '../ui.jsx'

export function Home({ user, zone }) {
  const { t } = useI18n()
  const [state, setState] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('kam-home-cache') || 'null')
      if (cached?.agenda && cached?.inbox) return { loading: false, error: null, data: cached }
    } catch { /* ignore */ }
    return { loading: true, error: null, data: null }
  })
  const [, setTick] = useState(0)

  useEffect(() => {
    let live = true
    const now = new Date()
    const to = new Date(now.getTime() + 14 * 86400000)
    api(`/api/agenda?from=${encodeURIComponent(now.toISOString())}&to=${encodeURIComponent(to.toISOString())}`)
      .then(async (agenda) => {
        const inbox = await api('/api/inbox')
        const data = { agenda, inbox }
        try { localStorage.setItem('kam-home-cache', JSON.stringify(data)) } catch { /* ignore */ }
        if (live) setState({ loading: false, error: null, data })
      })
      .catch((error) => {
        if (!live) return
        setState((current) => current.data ? { ...current, loading: false, error: null } : { loading: false, error, data: null })
      })
    return () => { live = false }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 30000)
    return () => window.clearInterval(timer)
  }, [])

  if (state.loading) return <div className="dashboard-loading"><Skeleton lines={6} /></div>
  if (state.error) return <Notice error={state.error} zone={zone} />

  const allMeetings = (state.data.agenda.meetings || []).filter((meeting) => meeting.status !== 'cancelled')
  const meetings = allMeetings.slice(0, 4)
  const inbox = collapseInbox(state.data.inbox || [], t)
  const unread = inbox.filter((item) => !item.read).slice(0, 4)
  const todayCount = allMeetings.filter((meeting) => sameDay(meeting.startsAt, zone)).length
  const unreadCount = inbox.filter((item) => !item.read).length
  const first = String(user.fullName || '').split(/\s+/)[0]

  return (
    <section className="home rise page-titled">
      <div className="home-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow-dot" />{t('home.class', { name: user.className })}</p>
          <h1>{t('home.hello', { name: first })}</h1>
          <p className="quiet">{todayCount === 0 ? t('home.todayLineNone', { date: todayLabel(zone) }) : todayCount === 1 ? t('home.todayLineOne', { date: todayLabel(zone) }) : t('home.todayLine', { date: todayLabel(zone), n: String(todayCount) })}</p>
        </div>
        <a className="button" href="/announce" onClick={open('/announce')}>{t('home.announceCta')}</a>
      </div>

      <div className="dashboard-stats">
        <article className="stat-card">
          <span className="stat-icon stat-indigo" aria-hidden="true">◷</span>
          <div><span className="stat-label">{t('home.statToday')}</span><strong>{todayCount}</strong><small>{t('home.statTodayHint')}</small></div>
        </article>
        <article className="stat-card">
          <span className="stat-icon stat-teal" aria-hidden="true">▤</span>
          <div><span className="stat-label">{t('home.statUpcoming')}</span><strong>{allMeetings.length}</strong><small>{t('home.statScheduled')}</small></div>
        </article>
        <article className="stat-card">
          <span className="stat-icon stat-amber" aria-hidden="true">✉</span>
          <div><span className="stat-label">{t('home.statUnread')}</span><strong>{unreadCount}</strong><small>{t('home.statInbox')}</small></div>
        </article>
      </div>

      <div className="home-grid">
        <div className="home-main-column">
          <a className="revise-banner" href="/revise" onClick={open('/revise')}>
            <Photo name="homeRevise" caption={false} className="banner-photo" eager />
            <div className="revise-banner-shade" />
            <div className="revise-banner-copy">
              <p className="eyebrow light">{t('nav.revise')}</p>
              <strong>{examBadge(t, zone)}</strong>
              <span>{t('home.reviseHint')}</span>
              <span className="chip">{t('home.continue')} <b aria-hidden="true">→</b></span>
            </div>
          </a>

          <section className="dashboard-panel">
            <div className="section-head">
              <div><p className="eyebrow">{t('home.planningEyebrow')}</p><h2>{t('home.next')}</h2></div>
              <a href="/agenda" onClick={open('/agenda')}>{t('home.seeAll')} <span aria-hidden="true">→</span></a>
            </div>
            {meetings.length === 0 ? <Empty text={t('home.empty')} /> : (
              <ul className="meet-list">
                {meetings.map((meeting, index) => (
                  <li key={meeting.id}>
                    <a href={`/meetings/${meeting.id}`} onClick={open(`/meetings/${meeting.id}`)}>
                      <Photo name={MEETING_THUMBS[index % MEETING_THUMBS.length]} caption={false} className="thumb" />
                      <div className="meeting-copy"><strong>{meeting.title}</strong><span>{formatWhen(meeting.startsAt, zone)}</span><span>{meeting.location || kindText(meeting.meetingType)}</span></div>
                      <em>{countdown(meeting.startsAt, t)}</em>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="home-side-column">
          <section className="dashboard-panel alerts-panel">
            <div className="section-head">
              <div><p className="eyebrow">{t('home.alertEyebrow')}</p><h2>{t('home.alerts')}</h2></div>
              <a href="/inbox" onClick={open('/inbox')}>{t('home.openInbox')} <span aria-hidden="true">→</span></a>
            </div>
            {unread.length === 0 ? <p className="quiet empty-inline">{t('home.noAlerts')}</p> : (
              <ul className="alert-list">
                {unread.map((item) => (
                  <li key={item.id}><a href="/inbox" onClick={open('/inbox')}><span className="alert-dot" /><div><strong>{item.title}</strong><span>{item.body}</span></div></a></li>
                ))}
              </ul>
            )}
          </section>
          <section className="dashboard-panel quick-panel">
            <div className="section-head"><div><p className="eyebrow">{t('home.quickEyebrow')}</p><h2>{t('home.shortcuts')}</h2></div></div>
            <div className="shortcut-row">
              <button type="button" className="shortcut-link" onClick={async () => {
                if (isStandalone()) { navigate('/start'); return }
                const result = await promptInstall()
                if (result !== 'installed') navigate('/start')
              }}><span className="shortcut-icon">↗</span><strong>{t('home.install')}</strong><span>{t('home.installHint')}</span></button>
              <a href="/revise" onClick={open('/revise')}><span className="shortcut-icon">✳</span><strong>{t('nav.revise')}</strong><span>{t('home.reviseHint')}</span></a>
            </div>
          </section>
        </aside>
      </div>
    </section>
  )
}

function sameDay(iso, zone) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
  return fmt.format(new Date(iso)) === fmt.format(new Date())
}

function todayLabel(zone) {
  const lang = typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.DateTimeFormat(lang, { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

function open(path) {
  return (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    navigate(path)
  }
}
