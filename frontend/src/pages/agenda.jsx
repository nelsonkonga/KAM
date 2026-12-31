import { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import { useI18n, language } from '../i18n.js'
import { weekdayIndex } from '../format.js'
import { navigate } from '../nav.js'
import { Notice, Skeleton } from '../ui.jsx'

export function Agenda({ zone }) {
  const { t } = useI18n()
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const [day, setDay] = useState(() => weekdayIndex(new Date().toISOString(), zone))

  useEffect(() => {
    let live = true
    const now = new Date()
    const to = new Date(now.getTime() + 8 * 86400000)
    api(`/api/agenda?from=${encodeURIComponent(now.toISOString())}&to=${encodeURIComponent(to.toISOString())}`)
      .then((data) => { if (live) setState({ loading: false, error: null, data }) })
      .catch((error) => { if (live) setState({ loading: false, error, data: null }) })
    return () => { live = false }
  }, [])

  const chips = useMemo(() => weekChips(zone), [zone])
  const blocks = dayBlocks(state.data, day, zone, t)
  const nextMeeting = (state.data?.meetings || [])
    .filter((meeting) => meeting.status !== 'cancelled' && new Date(meeting.startsAt).getTime() >= Date.now())
    .sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)))[0]

  return (
    <section className="agenda-page rise" data-tour="agenda">
      <header className="agenda-desktop-head">
        <h1>{t('agenda.pageTitle')}</h1>
        <p className="quiet">{weekLead(zone)}</p>
      </header>
      <div className="day-chips" role="tablist" aria-label={t('agenda.pageTitle')}>
        {chips.map((chip) => (
          <button key={chip.day} type="button" role="tab" className={`day-chip${chip.day === day ? ' on' : ''}`} aria-selected={chip.day === day} onClick={() => setDay(chip.day)}>
            <span>{chip.wd}</span>
            <strong>{chip.num}</strong>
          </button>
        ))}
      </div>
      {state.loading ? <Skeleton lines={4} /> : null}
      <Notice error={state.error} zone={zone} />
      {state.loading ? null : <div className="agenda-layout">
        <div className={`agenda-list${blocks.length === 0 ? ' is-empty' : ''}`}>
          {!state.loading && blocks.length === 0 ? (
            <div className="agenda-empty">
              <img src="/photos/agenda-next.webp" alt={t('photo.agendaNext')} width="640" height="400" />
              <p className="quiet">{t('agenda.emptyDay')}</p>
            </div>
          ) : null}
          {blocks.map((block) => (
            <article key={block.id} className="time-card">
              <div className={`time-box ${block.tone}`}>
                <span>{block.start}</span>
                <span>{block.end}</span>
              </div>
              <div className="time-copy">
                <strong>{block.title}</strong>
                <p className="quiet">{block.place}</p>
                <span className={`chip${block.tone === 'accent' ? ' warm' : ''}`}>{block.badge}</span>
              </div>
            </article>
          ))}
        </div>
        <aside className="agenda-side">
          <img className="agenda-photo" src="/photos/agenda-next.webp" alt={t('photo.agendaNext')} width="640" height="400" loading="eager" fetchPriority="high" />
          <p>{nextMeeting ? t('agenda.nextReal', { title: nextMeeting.title }) : t('agenda.noNext')}</p>
          {nextMeeting?.location ? <p className="quiet">{nextMeeting.location}</p> : null}
        </aside>
      </div>}
    </section>
  )
}

function weekChips(zone) {
  const locale = language() === 'en' ? 'en-GB' : 'fr-FR'
  const today = new Date()
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short' }).format(today)
  const index = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[parts] || 0
  const monday = new Date(today.getTime() - index * 86400000)
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(monday.getTime() + offset * 86400000)
    return {
      day: offset + 1,
      wd: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: zone }).format(date),
      num: new Intl.DateTimeFormat(locale, { day: '2-digit', timeZone: zone }).format(date),
    }
  })
}

function dayBlocks(data, day, zone, t) {
  const courses = (data?.courses || []).filter((course) => course.dayOfWeek === day)
  const meetings = (data?.meetings || []).filter((meeting) => weekday(meeting.startsAt, zone) === day)
  const rows = [
    ...courses.map((course, index) => ({
      id: `c-${index}`,
      start: clockBlock(course.startBlock),
      end: clockBlock(course.endBlock),
      title: course.label,
      place: t('agenda.roomDefault'),
      badge: t('agenda.badgeOfficial'),
      tone: 'dark',
    })),
    ...meetings.map((meeting) => ({
      id: meeting.id,
      start: clock(meeting.startsAt, zone),
      end: clock(meeting.endsAt || meeting.startsAt, zone),
      title: meeting.title,
      place: meeting.location || meeting.groupName,
      badge: t('agenda.overlapOk'),
      tone: 'accent',
    })),
  ]
  return rows
}

function weekday(iso, zone) {
  const name = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: zone }).format(new Date(iso))
  return { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[name] || 1
}

function clock(iso, zone) {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(new Date(iso))
}

function clockBlock(block) {
  const minutes = Number(block) * 15
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function weekLead(zone) {
  const locale = language() === 'en' ? 'en-GB' : 'fr-FR'
  const today = new Date()
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short' }).format(today)
  const index = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[weekday] || 0
  const monday = new Date(today.getTime() - index * 86400000)
  const sunday = new Date(monday.getTime() + 6 * 86400000)
  const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: zone })
  return `${fmt.format(monday)} – ${fmt.format(sunday)}`
}

export function openMeeting(id) {
  navigate(`/meetings/${id}`)
}
