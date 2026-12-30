import { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import { useI18n, language } from '../i18n.js'
import { navigate } from '../nav.js'
import { Notice, Skeleton } from '../ui.jsx'

export function Agenda({ zone }) {
  const { t } = useI18n()
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const [day, setDay] = useState(2)

  useEffect(() => {
    let live = true
    const now = new Date()
    const to = new Date(now.getTime() + 8 * 86400000)
    api(`/api/agenda?from=${encodeURIComponent(now.toISOString())}&to=${encodeURIComponent(to.toISOString())}`)
      .then((data) => { if (live) setState({ loading: false, error: null, data }) })
      .catch((error) => { if (live) setState({ loading: false, error, data: null }) })
    return () => { live = false }
  }, [])

  const chips = useMemo(() => weekChips(), [])
  const blocks = dayBlocks(state.data, day, zone, t)

  return (
    <section className="agenda-page rise" data-tour="agenda">
      <header className="agenda-desktop-head">
        <h1>{t('agenda.pageTitle')}</h1>
        <p className="quiet">{t('agenda.pageLead')}</p>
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
      <div className="agenda-layout">
        <div className="agenda-list">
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
          <img src="/photos/agenda-next.webp" alt={t('photo.agendaNext')} width="640" height="400" loading="lazy" />
          <p>{t('agenda.nextSession')}</p>
          <img src="/photos/agenda-sport.webp" alt={t('photo.agendaSport')} width="640" height="400" loading="lazy" />
          <p className="sport-cap">{t('agenda.sportBlock')}</p>
        </aside>
      </div>
    </section>
  )
}

function weekChips() {
  const fr = language() !== 'en'
  const labels = fr
    ? [['Lun', '28'], ['Mar', '29'], ['Mer', '30'], ['Jeu', '31'], ['Ven', '01'], ['Sam', '02'], ['Dim', '03']]
    : [['Mon', '28'], ['Tue', '29'], ['Wed', '30'], ['Thu', '31'], ['Fri', '01'], ['Sat', '02'], ['Sun', '03']]
  return labels.map(([wd, num], index) => ({ day: index + 1, wd, num }))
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
  if (rows.length) return rows
  return [
    { id: 'd1', start: '08:00', end: '10:00', title: t('agenda.demo1'), place: t('agenda.demo1Place'), badge: t('agenda.badgeOfficial'), tone: 'dark' },
    { id: 'd2', start: '10:30', end: '12:30', title: t('agenda.demo2'), place: t('agenda.demo2Place'), badge: t('agenda.badgeEstablished'), tone: 'mid' },
    { id: 'd3', start: '14:00', end: '16:00', title: t('agenda.demo3'), place: t('agenda.demo3Place'), badge: t('agenda.badgeNotes'), tone: 'soft' },
    { id: 'd4', start: '16:30', end: '18:00', title: t('agenda.demo4'), place: t('agenda.demo4Place'), badge: t('agenda.overlapOk'), tone: 'accent' },
  ]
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

export function openMeeting(id) {
  navigate(`/meetings/${id}`)
}
