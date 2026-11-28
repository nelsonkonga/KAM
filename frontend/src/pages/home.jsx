import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { countdown, formatWhen } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Empty, LinkButton, Notice, Photo, Skeleton, Status } from '../ui.jsx'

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
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 30000)
    return () => window.clearInterval(timer)
  }, [])

  if (state.loading) return <Skeleton lines={5} />
  if (state.error) return <Notice error={state.error} zone={zone} />

  const meetings = (state.data.agenda.meetings || [])
    .filter((meeting) => meeting.status !== 'cancelled')
    .slice(0, 4)
  const unread = (state.data.inbox || []).filter((item) => !item.read).slice(0, 4)

  return (
    <section className="rise">
      <div className="hero">
        <div>
          <p className="eyebrow">{t('home.class', { name: user.className })}</p>
          <h1>{t('home.greeting', { name: user.fullName })}</h1>
          <p className="lead">{t('app.tagline')}</p>
          <div className="actions">
            <LinkButton to="/announce">{t('nav.announce')}</LinkButton>
            <LinkButton to="/start">{t('home.install')}</LinkButton>
          </div>
        </div>
        <Photo />
      </div>
      <div className="split">
        <section>
          <h2>{t('home.next')}</h2>
          {meetings.length === 0 ? <Empty text={t('home.empty')} /> : (
            <ul className="cards">
              {meetings.map((meeting) => (
                <li key={meeting.id}>
                  <a href={`/meetings/${meeting.id}`} onClick={open(`/meetings/${meeting.id}`)}>
                    <Status kind="busy" />
                    <strong>{meeting.title}</strong>
                    <span>{meeting.groupName}</span>
                    <span>{formatWhen(meeting.startsAt, zone)}</span>
                    <span>{countdown(meeting.startsAt, t)}</span>
                    <span>{kindText(meeting.status)}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2>{t('home.alerts')}</h2>
          {unread.length === 0 ? <p>{t('home.noAlerts')}</p> : (
            <ul className="cards">
              {unread.map((item) => (
                <li key={item.id}>
                  <a href="/inbox" onClick={open('/inbox')}>
                    <Status kind="conflict" />
                    <strong>{item.title}</strong>
                    <span>{item.body}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  )
}

function open(path) {
  return (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    navigate(path)
  }
}
