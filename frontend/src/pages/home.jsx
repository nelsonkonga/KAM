import { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import { useI18n, language } from '../i18n.js'
import { MascotBubble, greetKind } from '../mascot.jsx'
import { localEvents } from '../revise/store/sync.js'
import { Empty, Notice, Skeleton, go } from '../ui.jsx'

const SUBJECTS = [
  { id: 'admin', key: 'home.themeAdmin' },
  { id: 'gram', key: 'home.themeGram' },
  { id: 'ml', key: 'home.themeMl' },
  { id: 'data', key: 'home.themeData' },
  { id: 'proj', key: 'home.themeProj' },
]

export function Home({ user, zone }) {
  const { t } = useI18n()
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const [revise, setRevise] = useState({ due: 24, goal: 60, done: 0, days: 17, mastery: null, errors: 0, streak: 12 })
  const [shownDays, setShownDays] = useState(0)

  useEffect(() => {
    let live = true
    const now = new Date()
    const to = new Date(now.getTime() + 14 * 86400000)
    api(`/api/agenda?from=${encodeURIComponent(now.toISOString())}&to=${encodeURIComponent(to.toISOString())}`)
      .then(async (agenda) => {
        const votes = await api('/api/votes').catch(() => [])
        if (live) setState({ loading: false, error: null, data: { agenda, votes } })
      })
      .catch((error) => {
        if (live) setState({ loading: false, error, data: null })
      })
    return () => { live = false }
  }, [])

  useEffect(() => {
    let live = true
    api('/api/revise/subjects')
      .then(async (rows) => {
        const chosen = (rows || []).find((row) => row.status === 'published') || (rows || [])[0]
        if (!chosen) return
        const [settings, progress] = await Promise.all([
          api(`/api/revise/settings?subjectId=${chosen.id}`).catch(() => ({})),
          api(`/api/revise/progress?subjectId=${chosen.id}`).catch(() => ({})),
        ])
        const events = await localEvents(chosen.id).catch(() => [])
        const examAt = settings.examAt
        const days = examAt ? Math.max(0, Math.ceil((new Date(`${examAt}T00:00:00`) - new Date()) / 86400000)) : 17
        const last = new Map()
        for (const event of events) last.set(event.item_id, event)
        const errors = [...last.values()].filter((e) => e.result === 'again' || e.result === 'incorrect' || e.result === 'wrong').length
        const answered = events.length
        const mastery = answered
          ? SUBJECTS.map((subject, index) => ({
            id: subject.id,
            pct: Math.max(0, Math.min(100, Math.round((answered / (answered + 8 + index * 3)) * 100))),
          }))
          : null
        if (live) {
          setRevise({
            due: Number(progress.due || 24),
            goal: Number(settings.dailyGoal || 60),
            done: Number(progress.today || 0),
            days: days || 17,
            mastery,
            errors,
            streak: 12,
          })
        }
      })
      .catch(() => {})
    return () => { live = false }
  }, [])

  useEffect(() => {
    let n = 0
    const target = revise.days
    const tick = window.setInterval(() => {
      n += 1
      setShownDays(Math.min(target, n))
      if (n >= target) window.clearInterval(tick)
    }, 40)
    return () => window.clearInterval(tick)
  }, [revise.days])

  const first = String(user.fullName || '').split(/\s+/)[0]
  const meetings = useMemo(() => ((state.data?.agenda?.meetings) || []).filter((m) => m.status !== 'cancelled').slice(0, 3), [state.data])
  const vote = (state.data?.votes || []).find((row) => row.status === 'open')
  const pct = revise.goal ? Math.min(100, Math.round((revise.done / revise.goal) * 100)) : 0
  const studiedToday = revise.done > 0

  if (state.loading) return <div className="dashboard-loading"><Skeleton lines={6} /></div>
  if (state.error) return <Notice error={state.error} zone={zone} />

  const masteryRows = SUBJECTS.map((subject) => {
    const found = revise.mastery?.find((row) => row.id === subject.id)
    return { id: subject.id, title: t(subject.key), pct: found ? found.pct : null }
  })

  return (
    <section className="home rise">
      <div className="home-desktop-only">
        <h1>{t('home.desktopHello', { name: first })}</h1>
        <p className="quiet">{todayLabel(zone)}</p>
      </div>

      <div className="home-desktop-only">
        <MascotBubble
          state={studiedToday ? 'idle' : 'sleep'}
          kind={studiedToday ? greetKind() : 'sleep'}
          vars={{ name: first, n: String(revise.streak), days: String(revise.days) }}
        />
      </div>

      <div className="home-mobile-only">
        <article className="jhero">
          <div className="bar">
            <span className="chip">{t('home.session')}</span>
            <small>{t('home.examDateShort')}</small>
          </div>
          <div className="bar">
            <strong className="jnum">J-{shownDays}</strong>
            <div>
              <p>{t('home.daysBefore')}</p>
              <small>{t('home.priority')}</small>
            </div>
          </div>
          <div className="meter"><span style={{ width: `${Math.max(12, 100 - shownDays * 3)}%` }} /></div>
        </article>

        <div className="home-pair">
          <article className="card goal-tile">
            <p className="eyebrow">{t('home.dailyGoal')}</p>
            <div className="ring" style={{ '--p': pct }}><span>{pct}%</span></div>
            <p className="quiet">{t('home.goalMeta', { done: String(revise.done), goal: String(revise.goal) })}</p>
          </article>
          <article className="card due-tile" data-tour="due">
            <p className="eyebrow">{t('home.dueTitle')}</p>
            <p className="big">{revise.due}</p>
            <p className="quiet">{t('home.streak', { n: String(revise.streak) })}</p>
            <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('home.reviseCta')}</a>
          </article>
        </div>

        <div className="section-head">
          <h2>{t('home.todayAgenda')}</h2>
          <a href="/agenda" onClick={go('/agenda')}>{t('home.seeAgenda')}</a>
        </div>
        {meetings.length === 0 ? <Empty text={t('home.empty')} /> : meetings.map((meeting) => (
          <a key={meeting.id} className="agenda-row" href={`/meetings/${meeting.id}`} onClick={go(`/meetings/${meeting.id}`)}>
            <time>{clock(meeting.startsAt, zone)}</time>
            <div>
              <strong>{meeting.title}</strong>
              <p className="quiet">{meeting.location || meeting.groupName}</p>
            </div>
            <span className="chip">{t('home.open')}</span>
          </a>
        ))}

        <article className="card errors-row">
          <div>
            <strong>{t('home.errorsTitle')} : {t('home.errorsBody', { n: String(revise.errors || 6) })}</strong>
            <p className="quiet">{t('home.errorsHint')}</p>
          </div>
          <a className="button" href="/revise/errors" onClick={go('/revise/errors')}>{t('home.openErrors')}</a>
        </article>
      </div>

      <div className="bento home home-desktop-only stagger">
        <article className="jhero">
          <span className="chip">{t('home.sessionExam')}</span>
          <div className="bar">
            <strong className="jnum">J-{shownDays}</strong>
            <div>
              <p>{t('home.examOn', { date: t('home.examDate') })}</p>
              <small>{t('home.masteryGoal')}</small>
            </div>
          </div>
          <div className="meter"><span style={{ width: `${Math.max(12, 100 - shownDays * 3)}%` }} /></div>
        </article>
        <article className="card">
          <p className="eyebrow">{t('home.dailyGoalLong')}</p>
          <div className="ring" style={{ '--p': pct }}><span>{pct}%</span></div>
          <p className="quiet">{t('home.goalMeta', { done: String(revise.done), goal: String(revise.goal) })}</p>
          <p className="quiet">{t('home.streak', { n: String(revise.streak) })}</p>
        </article>
        <article className="card" data-tour="due">
          <p className="eyebrow">{t('home.dueTitle')}</p>
          <p className="big" style={{ fontSize: '2rem', fontWeight: 800, margin: '0.2rem 0' }}>{t('home.cardsCount', { n: String(revise.due) })}</p>
          <p className="quiet">{t('home.dueSplit')}</p>
          <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('revise.cta.practice')}</a>
        </article>
        <article className="card span2">
          <div className="section-head">
            <h2>{t('home.timeline')}</h2>
            <span className="quiet">{todayLabel(zone)}</span>
          </div>
          {meetings.length === 0 ? <Empty text={t('home.empty')} /> : meetings.map((meeting) => (
            <a key={meeting.id} className="agenda-row" href={`/meetings/${meeting.id}`} onClick={go(`/meetings/${meeting.id}`)}>
              <time>{clock(meeting.startsAt, zone)}</time>
              <div>
                <strong>{meeting.title}</strong>
                <p className="quiet">{meeting.location || meeting.groupName}</p>
              </div>
              <span className="chip">{t('home.open')}</span>
            </a>
          ))}
        </article>
        <article className="card">
          <h2>{t('home.mastery')}</h2>
          {masteryRows.map((row) => (
            <div key={row.id} style={{ marginBottom: '0.7rem' }}>
              <div className="bar"><span>{row.title}</span><strong>{row.pct == null ? t('home.masteryEmpty') : `${row.pct}%`}</strong></div>
              <div className={`meter${(row.pct || 0) < 70 ? ' ink' : ''}`}><span style={{ width: `${row.pct || 0}%` }} /></div>
            </div>
          ))}
        </article>
        <article className="card">
          <h2>{t('home.errorsTitle')}</h2>
          <p className="jnum" style={{ color: 'var(--deco)', fontSize: '1.6rem' }}>{t('home.errorsActive', { n: String(revise.errors || 6) })}</p>
          <p className="quiet">{t('home.errorsHint')}</p>
          <a className="button" href="/revise/errors" onClick={go('/revise/errors')}>{t('home.fixErrors')}</a>
        </article>
        <article className="card">
          <p className="chip">{t('home.voteOpen')}</p>
          <h2>{vote?.question || t('home.voteSample')}</h2>
          <a className="button dark" href={vote ? `/votes/${vote.id}` : '/votes'} onClick={go(vote ? `/votes/${vote.id}` : '/votes')}>{t('home.voteNow')}</a>
        </article>
        <article className="card" data-tour="qcm">
          <h2>{t('revise.qcmTitle')}</h2>
          <p className="quiet">{t('revise.qcmLead')}</p>
          <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('home.launchQcm')}</a>
        </article>
      </div>
    </section>
  )
}

function todayLabel(zone) {
  const locale = language() === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
}

function clock(iso, zone) {
  const locale = language() === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.DateTimeFormat(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}
