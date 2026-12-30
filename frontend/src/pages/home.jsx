import { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import { formatWhen } from '../format.js'
import { useI18n } from '../i18n.js'
import { MascotBubble, greetKind } from '../mascot.jsx'
import { localEvents } from '../revise/store/sync.js'
import { Empty, Notice, Skeleton, go } from '../ui.jsx'

export function Home({ user, zone }) {
  const { t } = useI18n()
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const [revise, setRevise] = useState({ due: 0, goal: 60, done: 0, days: 17, mastery: [], errors: 0, streak: 12 })
  const [shownDays, setShownDays] = useState(0)

  useEffect(() => {
    let live = true
    const now = new Date()
    const to = new Date(now.getTime() + 14 * 86400000)
    api(`/api/agenda?from=${encodeURIComponent(now.toISOString())}&to=${encodeURIComponent(to.toISOString())}`)
      .then(async (agenda) => {
        const inbox = await api('/api/inbox').catch(() => [])
        const votes = await api('/api/votes').catch(() => [])
        if (live) setState({ loading: false, error: null, data: { agenda, inbox, votes } })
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
        const [pack, settings, progress] = await Promise.all([
          api(`/api/revise/subjects/${chosen.id}`).catch(() => null),
          api(`/api/revise/settings?subjectId=${chosen.id}`).catch(() => ({})),
          api(`/api/revise/progress?subjectId=${chosen.id}`).catch(() => ({})),
        ])
        const events = await localEvents(chosen.id).catch(() => [])
        const examAt = settings.examAt
        const days = examAt ? Math.max(0, Math.ceil((new Date(examAt) - new Date()) / 86400000)) : 17
        const items = pack?.pack?.items || []
        const themes = pack?.pack?.themes || []
        const mastery = themes.filter((th) => th.categorie !== 'famille').slice(0, 5).map((theme) => {
          const pool = items.filter((item) => item.theme === theme.id)
          const seen = new Set(events.filter((e) => pool.some((item) => item.id === e.item_id)).map((e) => e.item_id))
          const pct = pool.length ? Math.round((seen.size / pool.length) * 100) : 0
          return { id: theme.id, title: theme.titre, pct }
        })
        const last = new Map()
        for (const event of events) last.set(event.item_id, event)
        const errors = [...last.values()].filter((e) => e.result === 'again' || e.result === 'incorrect' || e.result === 'wrong').length
        if (live) {
          setRevise({
            due: Number(progress.due || 24),
            goal: Number(settings.dailyGoal || 60),
            done: Number(progress.today || 0),
            days,
            mastery,
            errors,
            streak: 12,
            subjectId: chosen.id,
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
  const meetings = useMemo(() => ((state.data?.agenda?.meetings) || []).filter((m) => m.status !== 'cancelled').slice(0, 4), [state.data])
  const vote = (state.data?.votes || []).find((row) => row.status === 'open')
  const pct = revise.goal ? Math.min(100, Math.round((revise.done / revise.goal) * 100)) : 0
  const studiedToday = revise.done > 0

  if (state.loading) return <div className="dashboard-loading"><Skeleton lines={6} /></div>
  if (state.error) return <Notice error={state.error} zone={zone} />

  return (
    <section className="home rise">
      <div className="bar">
        <div>
          <h1>{t('home.hello', { name: first })}</h1>
          <p className="quiet">{t('home.sessionLine', { date: todayLabel(zone) })}</p>
        </div>
      </div>
      <MascotBubble
        state={studiedToday ? 'idle' : 'sleep'}
        kind={studiedToday ? greetKind() : 'sleep'}
        vars={{ name: first, n: String(revise.streak), days: String(revise.days) }}
      />

      <div className="bento home stagger">
        <article className="jhero">
          <p className="chip">{t('home.session')}</p>
          <div className="bar">
            <strong className="jnum">J-{shownDays}</strong>
            <div>
              <p>{t('home.examOn', { date: t('home.examDate') })}</p>
              <small>{t('home.priority')}</small>
            </div>
          </div>
          <div className="meter"><span style={{ width: `${Math.max(8, 100 - shownDays * 3)}%` }} /></div>
        </article>

        <article className="card">
          <p className="eyebrow">{t('home.dailyGoal')}</p>
          <div className="ring" style={{ '--p': pct }}><span>{pct}%</span></div>
          <p className="quiet">{t('home.goalMeta', { done: String(revise.done), goal: String(revise.goal) })}</p>
        </article>

        <article className="card" data-tour="due">
          <p className="eyebrow">{t('home.dueTitle')}</p>
          <p className="jnum" style={{ fontSize: '2.2rem', margin: 0 }}>{revise.due}</p>
          <p className="quiet">{t('home.streak', { n: String(revise.streak) })}</p>
          <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('home.reviseCta')}</a>
        </article>

        <article className="card span2">
          <div className="section-head">
            <h2>{t('home.todayAgenda')}</h2>
            <a href="/agenda" onClick={go('/agenda')}>{t('home.seeAgenda')}</a>
          </div>
          {meetings.length === 0 ? <Empty text={t('home.empty')} /> : (
            <div className="timeline">
              {meetings.map((meeting) => (
                <a key={meeting.id} className="tl-item" href={`/meetings/${meeting.id}`} onClick={go(`/meetings/${meeting.id}`)}>
                  <time>{clock(meeting.startsAt, zone)}</time>
                  <div>
                    <strong>{meeting.title}</strong>
                    <p className="quiet">{meeting.location || meeting.groupName}</p>
                  </div>
                  <span className="chip">{t('home.open')}</span>
                </a>
              ))}
            </div>
          )}
        </article>

        <article className="card">
          <h2>{t('home.mastery')}</h2>
          {(revise.mastery.length ? revise.mastery : fallbackMastery(t)).map((row) => (
            <div key={row.id} style={{ marginBottom: '0.65rem' }}>
              <div className="bar"><span>{row.title}</span><strong>{row.pct}%</strong></div>
              <div className={`meter${row.pct < 70 ? ' ink' : ''}`}><span style={{ width: `${row.pct}%` }} /></div>
            </div>
          ))}
        </article>

        <article className="card">
          <h2>{t('home.errorsTitle')}</h2>
          <p>{t('home.errorsBody', { n: String(revise.errors || 6) })}</p>
          <a className="button" href="/revise/errors" onClick={go('/revise/errors')}>{t('home.openErrors')}</a>
        </article>

        {vote ? (
          <article className="card">
            <p className="chip">{t('home.voteOpen')}</p>
            <h2>{vote.question}</h2>
            <a className="button dark" href={`/votes/${vote.id}`} onClick={go(`/votes/${vote.id}`)}>{t('home.voteNow')}</a>
          </article>
        ) : (
          <article className="card">
            <p className="chip">{t('home.voteOpen')}</p>
            <h2>{t('home.voteSample')}</h2>
            <a className="button dark" href="/votes" onClick={go('/votes')}>{t('home.voteNow')}</a>
          </article>
        )}

        <article className="card" data-tour="qcm">
          <h2>{t('revise.qcmTitle')}</h2>
          <p className="quiet">{t('revise.qcmLead')}</p>
          <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('revise.cta.start')}</a>
        </article>
      </div>
    </section>
  )
}

function fallbackMastery(t) {
  return [
    { id: 'a', title: t('home.themeAdmin'), pct: 85 },
    { id: 'b', title: t('home.themeGram'), pct: 64 },
    { id: 'c', title: t('home.themeMl'), pct: 58 },
    { id: 'd', title: t('home.themeData'), pct: 72 },
    { id: 'e', title: t('home.themeProj'), pct: 78 },
  ]
}

function todayLabel(zone) {
  return new Intl.DateTimeFormat(undefined, { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

function clock(iso, zone) {
  return new Intl.DateTimeFormat(undefined, { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}
