import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { countdown, formatWhen } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { MEETING_THUMBS } from '../photos.js'
import { Empty, Notice, Photo, Skeleton } from '../ui.jsx'

export function Home({ user, zone }) {
  const { t } = useI18n()
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const [, setTick] = useState(0)

  useEffect(() => {
    let live = true
    const now = new Date()
    const to = new Date(now.getTime() + 14 * 86400000)
    api(`/api/agenda?from=${encodeURIComponent(now.toISOString())}&to=${encodeURIComponent(to.toISOString())}`)
      .then(async (agenda) => {
        const inbox = await api('/api/inbox')
        if (live) setState({ loading: false, error: null, data: { agenda, inbox } })
      })
      .catch((error) => {
        if (live) setState({ loading: false, error, data: null })
      })
    return () => { live = false }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 30000)
    return () => window.clearInterval(timer)
  }, [])

  if (state.loading) return <Skeleton lines={5} />
  if (state.error) return <Notice error={state.error} zone={zone} />

  const meetings = (state.data.agenda.meetings || []).filter((meeting) => meeting.status !== 'cancelled').slice(0, 4)
  const unread = (state.data.inbox || []).filter((item) => !item.read).slice(0, 4)
  const todayCount = meetings.filter((meeting) => sameDay(meeting.startsAt, zone)).length
  const first = String(user.fullName || '').split(/\s+/)[0]

  return (
    <section className="home rise">
      <p className="eyebrow">{t('home.class', { name: user.className })}</p>
      <h1>{t('home.hello', { name: first })}</h1>
      <p className="quiet">{t('home.todayLine', { date: todayLabel(zone), n: String(todayCount) })}</p>
      <a className="button announce-cta" href="/announce" onClick={open('/announce')}>{t('home.announceCta')}</a>
      <a className="revise-banner" href="/revise" onClick={open('/revise')}>
        <Photo name="homeRevise" caption={false} className="banner-photo" />
        <div className="revise-banner-copy">
          <p className="eyebrow light">{t('nav.revise')}</p>
          <strong>{t('home.examSoon')}</strong>
          <span className="chip">{t('home.continue')}</span>
        </div>
      </a>
      <div className="section-head">
        <h2>{t('home.next')}</h2>
        <a href="/agenda" onClick={open('/agenda')}>{t('home.seeAll')}</a>
      </div>
      {meetings.length === 0 ? <Empty text={t('home.empty')} /> : (
        <ul className="meet-list">
          {meetings.map((meeting, index) => (
            <li key={meeting.id}>
              <a href={`/meetings/${meeting.id}`} onClick={open(`/meetings/${meeting.id}`)}>
                <Photo name={MEETING_THUMBS[index % MEETING_THUMBS.length]} caption={false} className="thumb" />
                <div>
                  <strong>{meeting.title}</strong>
                  <span>{formatWhen(meeting.startsAt, zone)}</span>
                  <span>{meeting.location || kindText(meeting.meetingType)}</span>
                </div>
                <em>{countdown(meeting.startsAt, t)}</em>
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className="section-head">
        <h2>{t('home.alerts')}</h2>
        <a href="/inbox" onClick={open('/inbox')}>{t('home.readAll')}</a>
      </div>
      {unread.length === 0 ? <p className="quiet">{t('home.noAlerts')}</p> : (
        <ul className="alert-list">
          {unread.map((item) => (
            <li key={item.id}>
              <a href="/inbox" onClick={open('/inbox')}>
                <strong>{item.title}</strong>
                <span>{item.body}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <h2>{t('home.shortcuts')}</h2>
      <div className="shortcut-row">
        <a href="/start" onClick={open('/start')}>
          <strong>{t('home.install')}</strong>
          <span>{t('home.installHint')}</span>
        </a>
        <a href="/revise" onClick={open('/revise')}>
          <strong>{t('nav.revise')}</strong>
          <span>{t('home.reviseHint')}</span>
        </a>
      </div>
    </section>
  )
}

function sameDay(iso, zone) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
  return fmt.format(new Date(iso)) === fmt.format(new Date())
}

function todayLabel(zone) {
  return new Intl.DateTimeFormat(undefined, { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

function open(path) {
  return (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    navigate(path)
  }
}
