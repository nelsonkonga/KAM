import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { blockClock, formatWhen, shiftDays, weekdayIndex, weekdayName, weekQuery } from '../format.js'
import { useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Button, Notice, Photo, Skeleton, Status } from '../ui.jsx'

export function Agenda({ zone }) {
  const { t } = useI18n()
  const [anchor, setAnchor] = useState(() => new Date().toISOString())
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const query = weekQuery(anchor, zone || 'UTC')
  const key = `${query.from}|${zone || ''}`

  useEffect(() => {
    let live = true
    setState({ loading: true, error: null, data: null })
    api(`/api/agenda?from=${encodeURIComponent(query.from)}&to=${encodeURIComponent(query.to)}`)
      .then((data) => {
        if (live) setState({ loading: false, error: null, data })
      })
      .catch((error) => {
        if (live) setState({ loading: false, error, data: null })
      })
    return () => {
      live = false
    }
  }, [key])

  const days = [1, 2, 3, 4, 5, 6, 7]
  return (
    <section className="agenda-page rise" data-tour="agenda">
      <div className="page-hero compact">
        <Photo name="meetingCall" caption={false} className="page-hero-photo" />
      </div>
      <header className="bar">
        <h1>{t('agenda.title')}</h1>
        <div className="actions">
          <Button type="button" variant="ghost" onClick={() => setAnchor(shiftDays(anchor, -7))}>{t('agenda.prev')}</Button>
          <Button type="button" variant="ghost" onClick={() => setAnchor(new Date().toISOString())}>{t('agenda.today')}</Button>
          <Button type="button" variant="ghost" onClick={() => setAnchor(shiftDays(anchor, 7))}>{t('agenda.next')}</Button>
        </div>
      </header>
      <p className="hint">{formatWhen(query.from, zone)}</p>
      <div className="legend" aria-label={t('agenda.legend')}>
        <Status kind="free" />
        <Status kind="busy" />
        <span className="status status-course">{t('agenda.course')}</span>
        <span className="status status-meeting">{t('agenda.meeting')}</span>
      </div>
      {state.loading ? <Skeleton lines={4} /> : null}
      <Notice error={state.error} zone={zone} />
      {state.data ? (
        <div className="week">
          {days.map((day) => {
            const courses = (state.data.courses || []).filter((course) => course.dayOfWeek === day)
            const meetings = (state.data.meetings || []).filter((meeting) => weekdayIndex(meeting.startsAt, zone) === day)
            const busy = (state.data.busy || []).filter((slot) => weekdayIndex(slot.startsAt, zone) === day)
            const quiet = courses.length + meetings.length + busy.length === 0
            return (
              <section key={day} className="day">
                <h2>{weekdayName(day)}</h2>
                {quiet ? <p className="quiet"><Status kind="free" /> {t('agenda.emptyDay')}</p> : null}
                {courses.map((course) => (
                  <article key={`${course.dayOfWeek}-${course.startBlock}-${course.label}`} className="slot course">
                    <span className="status status-course">{t('agenda.course')}</span>
                    <strong>{course.label}</strong>
                    <span>{blockClock(course.startBlock)} à {blockClock(course.endBlock)}</span>
                  </article>
                ))}
                {meetings.map((meeting) => (
                  <article key={meeting.id} className="slot meeting">
                    <span className="status status-meeting">{t('agenda.meeting')}</span>
                    <a href={`/meetings/${meeting.id}`} onClick={(event) => open(event, `/meetings/${meeting.id}`)}>{meeting.title}</a>
                    <span>{meeting.groupName}</span>
                    <span>{formatWhen(meeting.startsAt, zone)}</span>
                  </article>
                ))}
                {busy.map((slot, index) => (
                  <article key={`${slot.startsAt}-${slot.groupName}-${index}`} className="slot busy">
                    <Status kind="busy" />
                    <span>{slot.groupName}</span>
                    <span>{formatWhen(slot.startsAt, zone)}</span>
                  </article>
                ))}
              </section>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

function open(event, path) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  navigate(path)
}
