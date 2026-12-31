import { Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import 'katex/dist/katex.min.css'
import { api } from '../api.js'
import { useI18n } from '../i18n.js'
import { navigate, routeParts } from '../nav.js'
import { Button, Empty, Field, Notice, Photo, Skeleton } from '../ui.jsx'
import { textToPack } from './logic/convert.js'
import { drawByWeight, masteryByTheme, missedResult, officialOrder, pickPractice, suggestedTheme, themeProgress } from './logic/draw.js'
import { EXPOSE_PHOTOS } from '../photos.js'
import { familyThemes, paperMinutes, papersByYear, presentPack, toolThemes } from './packView.js'
import { ratingFromAnswer, reviewCard } from './logic/fsrs.js'
import { cardStates, dueCards, masteryPercent, missedIds, seenCount } from './logic/progress.js'
import { abstentionCost, examScore, gradeItem } from './logic/grade.js'
import { copyReport, DEFAULT_SERIES, formatDuration, gradeReveal, hasAttempt, labelsFor, prepareQueue, secondsFor } from './logic/reveal.js'
import { renderMarkdown } from './logic/markdown.js'
import { validatePack } from './logic/validatePack.js'
import { activePack, cacheUser, enqueueEvent, flushSync, localEvents, savePack } from './store/sync.js'
import { ExerciseHub, FormatExam, GuidedCalc, GuidedTable, MixedMock, PaperExercise, ShortAnswer } from './exercises.jsx'
import { MascotBubble } from '../mascot.jsx'
import { BoardCards, BoardErrors, BoardExam, BoardHub, BoardLibrary, BoardMastery, BoardQcm, BoardResults } from '../screens/reviseBoards.jsx'
import { BoardCalc, BoardFormat, BoardShort } from '../screens/restBoards.jsx'
import { BoardMixed, BoardPaper, BoardTable } from '../screens/lastBoards.jsx'
import { playSound } from '../sound.js'
import { publicExplanation } from './explain.js'

export function Revise({ user, archived }) {
  const { t } = useI18n()
  const { parts } = routeParts()
  const section = parts[1] || 'today'
  const [subjects, setSubjects] = useState(() => {
    try { return JSON.parse(localStorage.getItem('kam-revise-subjects') || 'null') } catch { return null }
  })
  const [pack, setPack] = useState(null)
  const [packLoading, setPackLoading] = useState(true)
  const [syncing, setSyncing] = useState(true)
  const [error, setError] = useState(null)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && navigator.onLine === false)

  useEffect(() => {
    cacheUser(user)
    const off = () => setOffline(true)
    const on = () => setOffline(false)
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => {
      window.removeEventListener('offline', off)
      window.removeEventListener('online', on)
    }
  }, [user])

  useEffect(() => {
    let live = true
    activePack().then((local) => {
      if (live && local) setPack({ ...local, pack: presentPack(local.pack) })
    }).catch(() => {})
    loadSubjects(user)
      .then((rows) => {
        if (!live) return
        setSubjects(rows)
        try { localStorage.setItem('kam-revise-subjects', JSON.stringify(rows)) } catch { /* ignore */ }
        if (!rows.length) { setPackLoading(false); setSyncing(false) }
      })
      .catch(async () => {
        const local = await activePack()
        if (!live) return
        setSubjects(local ? [{ id: local.id, title: local.title, status: 'published' }] : [])
        if (!local) { setPackLoading(false); setSyncing(false) }
      })
    return () => { live = false }
  }, [user])

  useEffect(() => {
    if (!subjects) return undefined
    if (subjects.length === 0) {
      setPackLoading(false)
      setSyncing(false)
      return undefined
    }
    const chosen = subjects.find((row) => row.status === 'published') || subjects[0]
    let live = true
    if (!pack) setPackLoading(true)
    api(`/api/revise/subjects/${chosen.id}`)
      .then(async (row) => {
        if (!live) return
        const hydrated = { ...row, manager: chosen.manager, classDailyGoal: row.classDailyGoal ?? chosen.classDailyGoal, pack: presentPack(row.pack) }
        await savePack(hydrated)
        setPack(hydrated)
        setPackLoading(false)
        await flushSync(row.id)
        window.dispatchEvent(new Event('kam-revise-sync'))
        if (live) setSyncing(false)
      })
      .catch(async () => {
        const local = await activePack()
        if (!live) return
        if (local) setPack({ ...local, pack: presentPack(local.pack) })
        setPackLoading(false)
        setSyncing(false)
      })
    return () => { live = false }
  }, [subjects])

  const links = [
    ['/revise', t('revise.nav.today')],
    ['/revise/practice', t('revise.nav.practice')],
    ['/revise/exam', t('revise.nav.exam')],
    ['/revise/errors', t('revise.nav.errors')],
    ['/revise/library', t('revise.nav.library')],
    ['/revise/settings', t('revise.nav.settings')],
  ]
  if (user.admin || subjects?.some((row) => row.manager)) links.push(['/revise/import', t('revise.nav.import')])

  if ((!subjects || (packLoading && !pack)) && section !== 'import') return <Skeleton lines={5} />
  if (syncing && !pack && section !== 'import') return <Skeleton lines={5} />
  if (error && section !== 'import') return <Notice error={error} />

  const session = ['practice', 'exam', 'short', 'calc', 'table', 'paper', 'mixed', 'cards'].includes(section)
  return (
    <section className="revise rise">
      {offline ? <p className="quiet" role="status">{t('revise.offline')}</p> : null}
      {archived ? <p className="banner" role="status">{t('revise.readonly')}</p> : null}
      {pack || section === 'import' ? renderSection(section, { pack, user, archived, setError, t, subjects }) : (packLoading ? <Skeleton lines={5} /> : <Empty text={t('revise.empty')} />)}
      {session ? null : null}
    </section>
  )
}

async function loadSubjects(user) {
  let rows = await api('/api/revise/subjects')
  if (Array.isArray(rows) && rows.length > 0) return rows
  if (!user?.admin) return rows || []
  try {
    const file = await fetch('/packs/admin-reseau.kam.json')
    if (!file.ok) return rows || []
    const data = new FormData()
    data.append('file', new File([await file.blob()], 'admin-reseau.kam.json', { type: 'application/json' }))
    const reply = await api('/api/revise/subjects/import', { method: 'POST', body: data })
    if (reply.subjectId) {
      await api(`/api/revise/subjects/${reply.subjectId}/publish`, { method: 'POST', body: { notes: 'builtin' } })
    }
    return api('/api/revise/subjects')
  } catch {
    return rows || []
  }
}

function renderSection(section, props) {
  if (section === 'today' || !section) return <Today {...props} />
  if (section === 'cards') return <CardReview {...props} />
  if (section === 'practice') return <Practice {...props} />
  if (section === 'exam') return <Exam {...props} />
  if (section === 'results') return <Exam {...props} />
  if (section === 'mastery') return <Mastery {...props} />
  if (section === 'library') return <Library {...props} />
  if (section === 'errors') return <Errors {...props} />
  if (['format', 'short', 'calc', 'table', 'paper', 'mixed'].includes(section)) return <EmptyFormat t={props.t} />
  if (section === 'import') return <ImportPack {...props} />
  if (section === 'format') return <FormatExam />
  if (section === 'short') return <ShortAnswer />
  if (section === 'calc') return <GuidedCalc />
  if (section === 'table') return <GuidedTable />
  if (section === 'paper') return <PaperExercise />
  if (section === 'mixed') return <MixedMock />
  if (section === 'exercises') return <ExerciseHub />
  if (section === 'mastery') return <Mastery {...props} />
  if (section === 'report') return <ReportQuestion {...props} />
  if (!props.pack) return <Empty text={props.t('revise.empty')} />
  if (section === 'practice') return <Practice {...props} />
  if (section === 'exam') return <Exam {...props} />
  if (section === 'errors') return <Errors {...props} />
  if (section === 'library') return <Library {...props} />
  if (section === 'settings') return <ReviseSettings {...props} />
  if (section === 'about') return <About />
  return <Today {...props} />
}

function Today({ pack, t }) {
  const [events, setEvents] = useState(null)
  const [settings, setSettings] = useState({})
  const [progress, setProgress] = useState({})
  const [showAll, setShowAll] = useState(false)
  useEffect(() => {
    const load = () => localEvents(pack.id).then((rows) => {
      setEvents(rows)
      window.dispatchEvent(new Event('kam-revise-errors'))
    })
    load()
    window.addEventListener('kam-revise-sync', load)
    api(`/api/revise/settings?subjectId=${pack.id}`).then(setSettings).catch(() => {})
    api(`/api/revise/progress?subjectId=${pack.id}`).then(setProgress).catch(() => {})
    return () => window.removeEventListener('kam-revise-sync', load)
  }, [pack.id])
  const items = pack.pack.items || []
  if (!events) return <Skeleton lines={5} />
  const mastery = masteryByTheme(items, events)
  const progressByTheme = themeProgress(items, events)
  const sug = suggestedTheme(pack.pack.themes, mastery)
  const examAt = settings.examAt
  const days = examAt ? Math.ceil((new Date(examAt) - new Date()) / 86400000) : null
  const due = dueCards(items, events).length
  const seen = seenCount(events, items)
  const classPct = masteryPercent(items, events)
  const errorCount = missedIds(events).length
  const paperCount = papersByYear(pack.pack).reduce((sum, group) => sum + group.papers.length, 0)
  const themeCount = (pack.pack.themes || []).filter((theme) => theme.categorie !== 'famille').length
  const themes = pack.pack.themes || []
  const exposes = themes.filter((theme) => theme.categorie === 'expose')
  const other = themes.filter((theme) => theme.categorie !== 'expose')
  const visible = showAll ? other : other.slice(0, 4)
  const countFor = (id) => items.filter((item) => item.theme === id).length
  const barClass = (value) => (value >= 0.7 ? 'hi' : value >= 0.5 ? 'mid' : value >= 0.3 ? 'warn' : 'lo')
  const subjects = [...other, ...exposes].map((theme) => {
    const themeItems = itemsForTheme(items, themes, theme)
    const pct = masteryPercent(themeItems, events)
    return [theme.titre || theme.id, pct, pct >= 70 ? 'hi' : 'ink']
  })
  return (
    <div className="revise-today">
      <div className="hub-top">
        <article className="jhero hub-hero" data-tour="due">
          <div className="hub-hero-copy">
            <span className="chip">{t('revise.dueKicker')}</span>
            <h2>{due === 1 ? t('revise.dueCountOne') : t('revise.dueCount', { n: String(due) })}</h2>
            <p>{pack.title || t('revise.subjectsTitle')}</p>
            <Button type="button" onClick={() => navigate('/revise/cards')}>{t('revise.launchDay')}</Button>
          </div>
          <MascotBubble state="idle" speak={false} size={78} />
        </article>
        <article className="card streak-card">
          <h2>{t('revise.streakTitle')}</h2>
          <div className="ring" style={{ '--p': classPct }}><span>{classPct}%</span></div>
          <p className="quiet">{t('revise.mastery', { value: String(classPct) })}</p>
          <p><strong>{seen === 1 ? t('revise.seenOne', { total: String(items.length) }) : t('revise.seen', { n: String(seen), total: String(items.length) })}</strong></p>
        </article>
      </div>
      <div className="hub-grid stagger">
        <a className="card hub-card featured" data-tour="qcm" href="/revise/practice" onClick={(e) => { e.preventDefault(); navigate('/revise/practice') }}><span className="chip">{t('revise.subjectsChip', { n: String(themeCount) })}</span><strong>{t('revise.delayedShort')}</strong><span className="quiet">{t('revise.delayedLead')}</span></a>
        <a className="card hub-card" href="/revise/exam" onClick={(e) => { e.preventDefault(); navigate('/revise/exam') }}><span className="chip">{t('revise.papersChip', { n: String(paperCount) })}</span><strong>{t('revise.mocksTitle')}</strong><span className="quiet">{t('revise.examLead')}</span></a>
        <a className="card hub-card" href="/revise/cards" onClick={(e) => { e.preventDefault(); navigate('/revise/cards') }}><span className="chip">{due === 1 ? t('revise.cardsChipOne') : t('revise.cardsChip', { n: String(due) })}</span><strong>{t('revise.cardsTitle')}</strong><span className="quiet">{t('revise.cardsLead')}</span></a>
        <a className="card hub-card" href="/revise/errors" onClick={(e) => { e.preventDefault(); navigate('/revise/errors') }}><span className="chip">{t('revise.errorsChip', { n: String(errorCount) })}</span><strong>{t('revise.errorsTitle')}</strong><span className="quiet">{t('revise.errorsLead')}</span></a>
        <a className="card hub-card" href="/revise/library" onClick={(e) => { e.preventDefault(); navigate('/revise/library') }}><strong>{t('revise.nav.library')}</strong></a>
        <a className="card hub-card" href="/revise/short" onClick={(e) => { e.preventDefault(); navigate('/revise/short') }}><strong>{t('exercise.short.title')}</strong></a>
        <a className="card hub-card" href="/revise/calc" onClick={(e) => { e.preventDefault(); navigate('/revise/calc') }}><strong>{t('exercise.calc.title')}</strong></a>
        <a className="card hub-card" href="/revise/table" onClick={(e) => { e.preventDefault(); navigate('/revise/table') }}><strong>{t('exercise.table.title')}</strong></a>
        <a className="card hub-card" href="/revise/paper" onClick={(e) => { e.preventDefault(); navigate('/revise/paper') }}><strong>{t('exercise.paper.title')}</strong></a>
        <a className="card hub-card" href="/revise/mixed" onClick={(e) => { e.preventDefault(); navigate('/revise/mixed') }}><strong>{t('exercise.mixed.title')}</strong></a>
      </div>
      <article className="card subject-panel">
        <h2>{t('revise.subjectsTitle')}</h2>
        <ul className="subject-list">
          {subjects.map(([title, pct, tone]) => (
            <li key={title} className="subject-row">
              <div className="bar"><strong>{title}</strong><span className={tone === 'hi' ? 'pct-hi' : ''}>{pct}%</span></div>
              <div className={`meter${tone === 'ink' || tone === 'mid' ? ' ink' : ''}`}><span style={{ width: `${pct}%` }} /></div>
            </li>
          ))}
        </ul>
      </article>
    </div>
  )
}

function itemsForTheme(items, themes, theme) {
  const children = new Set((themes || []).filter((row) => row.parent === theme.id).map((row) => row.id))
  return (items || []).filter((item) => item.theme === theme.id || item.famille === theme.id || children.has(item.theme))
}

function seriesLabel(t, n, total) {
  if (n === 1 && total === 1) return t('revise.filter.seriesOneOne')
  if (n === 1) return t('revise.filter.seriesOne', { total: String(total) })
  return t('revise.filter.series', { n: String(n), total: String(total) })
}

function EmptyFormat({ t }) {
  return <Empty text={t('revise.formatEmpty')} />
}

function CardReview({ pack, t, archived }) {
  const [events, setEvents] = useState(null)
  const [session, setSession] = useState(null)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    localEvents(pack.id).then((rows) => {
      setEvents(rows)
      const flash = (pack.pack.items || []).filter((item) => item.type === 'flashcard')
      const pool = flash.length ? flash : (pack.pack.items || [])
      setSession(dueCards(pool, rows))
    })
  }, [pack.id])
  if (!events || !session) return <Skeleton lines={4} />
  const due = session
  if (!due.length) return <Empty text={t('revise.cards.none')} />
  const item = due[Math.min(index, due.length - 1)]
  const answer = item.type === 'flashcard'
    ? item.verso
    : labelsFor(item, (item.reponses || []).map(String)).join(' · ')
  async function rate(rating) {
    if (archived) return
    const previous = cardStates(events)[item.id]
    const next = reviewCard(previous, rating)
    const stored = await enqueueEvent({
      subject_id: pack.id,
      item_id: item.id,
      result: rating,
      mode: 'fsrs',
      payload: { rating, due: next.due, correct: rating === 'good' || rating === 'easy' || rating === 'hard' },
    })
    setEvents((current) => [...current, stored])
    flushSync(pack.id)
    setOpen(false)
    setIndex((value) => value + 1)
  }
  if (index >= due.length) {
    return (
      <div className="card-review">
        <h1>{t('revise.cards.done')}</h1>
        <p>{t('revise.dueCount', { n: '0' })}</p>
        <Button type="button" onClick={() => navigate('/revise')}>{t('revise.exam.back')}</Button>
      </div>
    )
  }
  return (
    <div className="card-review">
      <p className="quiet">{t('revise.cardProgress', { n: String(index + 1), total: String(due.length) })}</p>
      <article className="card flash-card">
        <p className="eyebrow">{t('revise.cards.front')}</p>
        {item.type === 'flashcard'
          ? <p>{item.recto}</p>
          : <div dangerouslySetInnerHTML={{ __html: renderMarkdown(item.enonce) }} />}
        {open ? (
          <>
            <p className="eyebrow">{t('revise.cards.back')}</p>
            {item.type === 'flashcard'
              ? <p>{item.verso}</p>
              : <div dangerouslySetInnerHTML={{ __html: renderMarkdown(publicExplanation(item.explication) || answer) }} />}
            {item.type !== 'flashcard' ? <p>{answer}</p> : null}
          </>
        ) : null}
      </article>
      {!open ? (
        <Button type="button" className="block" onClick={() => setOpen(true)}>{t('revise.cards.reveal')}</Button>
      ) : (
        <div className="rate-row">
          <Button type="button" variant="ghost" disabled={archived} onClick={() => rate('again')}>{t('revise.rate.again')}</Button>
          <Button type="button" variant="ghost" disabled={archived} onClick={() => rate('hard')}>{t('revise.rate.hard')}</Button>
          <Button type="button" disabled={archived} onClick={() => rate('good')}>{t('revise.rate.good')}</Button>
          <Button type="button" disabled={archived} onClick={() => rate('easy')}>{t('revise.rate.easy')}</Button>
        </div>
      )}
    </div>
  )
}

function Practice({ pack, t, archived }) {
  const [events, setEvents] = useState([])
  const [theme, setTheme] = useState(() => {
    if (typeof location === 'undefined') return ''
    return (new URLSearchParams(location.search).get('theme') || '').replace(/^expose-/, '')
  })
  const [family, setFamily] = useState('')
  const [count, setCount] = useState(() => Math.min(20, Math.max(1, (pack.pack.items || []).length)))
  const [queue, setQueue] = useState(null)
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState([])
  const [comments, setComments] = useState({})
  const [generalComment, setGeneralComment] = useState('')
  const [startedAt, setStartedAt] = useState(0)

  useEffect(() => {
    localEvents(pack.id).then((rows) => {
      setEvents(rows)
      window.dispatchEvent(new Event('kam-revise-errors'))
    })
  }, [pack.id])


  function start() {
    const missed = new Set(events.filter((e) => missedResult(e.result)).map((e) => e.item_id))
    const seen = new Set(events.map((e) => e.item_id))
    const due = new Set(events.filter(function (row) { return Number(row.due || 0) <= Date.now() }).map((row) => row.item_id))
    const picked = pickPractice(pack.pack.items, {
      theme: theme || undefined,
      family: theme ? undefined : (family || undefined),
      missedIds: missed,
      seenIds: seen,
      dueIds: due,
      count: Number(count) || DEFAULT_SERIES,
    })
    setQueue(prepareQueue(picked))
    setIndex(0)
    setDone([])
    setComments({})
    setGeneralComment('')
    setStartedAt(Date.now())
  }

  if (!queue) {
    const families = familyThemes(pack.pack)
    const tools = toolThemes(pack.pack, family || undefined)
    const pool = (pack.pack.items || []).filter((item) => {
      if (theme) return item.theme === theme
      if (family) return item.famille === family
      return true
    })
    return (
      <form className="narrow qcm-start" onSubmit={(event) => { event.preventDefault(); start() }}>
        <h1>{t('revise.delayedShort')}</h1>
        <p className="quiet">{t('revise.filter.pickOne')}</p>
        <Field id="family" label={t('revise.filter.family')}>
          <select id="family" value={family} onChange={(e) => { setFamily(e.target.value); setTheme('') }}>
            <option value="">{t('revise.filter.allCount', { n: String((pack.pack.items || []).length) })}</option>
            {families.map((row) => {
              const n = (pack.pack.items || []).filter((item) => item.famille === row.id).length
              return <option key={row.id} value={row.id}>{row.titre} ({n})</option>
            })}
          </select>
        </Field>
        <Field id="theme" label={t('revise.filter.theme')}>
          <select id="theme" value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="">{family ? t('revise.filter.familyAll', { n: String(pool.length) }) : t('revise.filter.allCount', { n: String((pack.pack.items || []).length) })}</option>
            {tools.map((row) => {
              const n = (pack.pack.items || []).filter((item) => item.theme === row.id).length
              return <option key={row.id} value={row.id}>{row.titre} ({n})</option>
            })}
          </select>
        </Field>
        <p className="hint">{seriesLabel(t, Math.min(Number(count) || DEFAULT_SERIES, pool.length), pool.length)}</p>
        <Field id="count" label={t('revise.filter.count')}>
          <input id="count" type="number" min="1" max={Math.max(1, pool.length)} value={count} onChange={(e) => setCount(e.target.value)} />
        </Field>
        <Button type="submit">{t('revise.cta.start')}</Button>
      </form>
    )
  }

  if (index >= queue.length) {
    const results = queue.map((item, i) => ({ item, ...(done[i] || { status: 'blank', correct: false, given: [] }) }))
    const themeLabel = (pack.pack.themes || []).find((row) => row.id === theme)?.titre
      || (pack.pack.themes || []).find((row) => row.id === family)?.titre
      || t('revise.filter.all')
    return (
      <AttemptReport
        t={t}
        pack={pack}
        title={t('revise.practice.done')}
        results={results}
        comments={comments}
        generalComment={generalComment}
        durationSeconds={Math.round((Date.now() - startedAt) / 1000)}
        themeLabel={themeLabel}
        onGeneralComment={setGeneralComment}
        onAgain={() => { setQueue(null); setDone([]); setIndex(0); setComments({}); setGeneralComment('') }}
      />
    )
  }

  const item = queue[index]
  const answered = done.length
  const themeItems = (pack.pack.items || []).filter((row) => row.theme === item.theme)
  return (
      <RevealQuestion
        key={item.id}
        item={item}
        pack={pack}
        progress={t('revise.qcmProgress', { n: String(index + 1).padStart(2, '0'), total: String(queue.length) })}
        sessionPct={Math.round((answered / queue.length) * 100)}
        themePct={masteryPercent(themeItems, events)}
        queue={queue}
        index={index}
        done={done}
        disabled={archived}
        comment={comments[item.id] || ''}
        onComment={(value) => setComments((current) => ({ ...current, [item.id]: value }))}
        onAnswer={async (answer, meta) => {
          const result = gradeReveal(item, answer)
          const rating = ratingFromAnswer(result.correct, meta.confidence, meta.durationMs)
          const row = {
            subject_id: pack.id,
            item_id: item.id,
            result: result.status === 'blank' ? 'skipped' : rating,
            mode: 'fsrs',
            payload: { answer, guess: meta.guess, rating, correct: result.correct },
            confidence: meta.confidence,
            duration_ms: meta.durationMs,
          }
          const stored = await enqueueEvent(row)
          setEvents((current) => [...current, stored])
          flushSync(pack.id)
          setDone((d) => [...d, { ...result, guess: meta.guess }])
          playSound(result.correct ? 'ok' : 'bad')
          return result
        }}
        onNext={() => setIndex((i) => i + 1)}
        t={t}
      />
  )
}

function Exam({ pack, t, archived, user }) {
  const formats = pack.pack.formats_examen || []
  const [formatId, setFormatId] = useState(formats[0]?.id || '')
  const [running, setRunning] = useState(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [left, setLeft] = useState(0)
  const [report, setReport] = useState(null)
  const [history, setHistory] = useState([])
  const [settings, setSettings] = useState({ scoreCorrect: 0.5, scoreWrong: -1, scoreBlank: 0 })

  useEffect(() => {
    api(`/api/revise/exams?subjectId=${pack.id}`).then(setHistory).catch(() => {})
    api(`/api/revise/settings?subjectId=${pack.id}`).then((row) => setSettings({ ...settings, ...row })).catch(() => {})
  }, [pack.id])

  useEffect(() => {
    if (!running) return undefined
    window.kamQuizActive = true
    const tick = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000)
    return () => { window.kamQuizActive = false; clearInterval(tick) }
  }, [running])

  function begin(items, format, official) {
    setRunning({ format, items, started: Date.now(), official })
    setIndex(0)
    setAnswers({})
    setLeft(Math.max(1, format.minutes) * 60)
    setReport(null)
  }

  function startBlank() {
    const format = formats.find((f) => f.id === formatId) || formats[0]
    if (!format) return
    begin(prepareQueue(drawByWeight(pack.pack.items, pack.pack.themes.filter((theme) => theme.categorie !== 'famille'), format.questions, { types: format.types })), format, false)
  }

  function startPaper(source) {
    const items = prepareQueue(officialOrder(pack.pack.items, source))
    const minutes = paperMinutes(source, items)
    begin(items, { id: source.id, titre: source.titre, minutes, questions: items.length }, true)
  }

  function finish() {
    const results = running.items.map((item) => {
      const answer = answers[item.id]
      return { item, answer, given: Array.isArray(answer) ? answer.map(String) : [], ...gradeItem(item, answer) }
    })
    const bareme = { bonne: Number(settings.scoreCorrect ?? 0.5), mauvaise: Number(settings.scoreWrong ?? -1), absente: Number(settings.scoreBlank ?? 0) }
    const score = examScore(results, bareme)
    const cost = abstentionCost(results, bareme)
    setReport({ results, score, cost, title: running.format.titre })
    api('/api/revise/exams', {
      method: 'POST',
      body: {
        subjectId: pack.id,
        formatId: running.format.id,
        startedAt: new Date(running.started).toISOString(),
        durationSeconds: Math.round((Date.now() - running.started) / 1000),
        score: score.raw,
        maxScore: score.max,
        gradeOn20: score.grade,
        itemIds: running.items.map((i) => i.id),
        answers,
        officialReplay: running.official,
      },
    }).then(() => api(`/api/revise/exams?subjectId=${pack.id}`).then(setHistory).catch(() => {})).catch(() => {})
    setRunning(null)
  }

  if (left === 0 && running) finish()

  if (report) {
    return (
      <AttemptReport
        t={t}
        pack={pack}
        title={report.title || t('revise.exam.bilanTitle')}
        results={report.results}
        score={report.score}
        cost={report.cost}
        onAgain={() => setReport(null)}
      />
    )
  }

  if (!running) {
    const years = papersByYear(pack.pack)
    return (
      <div className="exam-home">
        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{t('revise.exam.pastKicker')}</p>
              <h2>{t('revise.exam.pastTitle')}</h2>
            </div>
          </div>
          <p className="quiet">{t('revise.exam.pastLead')}</p>
          {years.length === 0 ? <Empty text={t('revise.exam.pastEmpty')} /> : years.map((group) => (
            <div key={group.year} className="year-block">
              <h3>{t('revise.exam.year', { year: String(group.year) })}</h3>
              <ul className="paper-grid">
                {group.papers.map((source) => {
                  const items = officialOrder(pack.pack.items, source)
                  const minutes = paperMinutes(source, items)
                  return (
                    <li key={source.id}>
                      <article className="paper-card">
                        <strong>{source.titre}</strong>
                        <p>{t('revise.exam.paperMeta', { n: String(items.length), minutes: String(minutes) })}</p>
                        <Button type="button" disabled={archived || items.length === 0} onClick={() => startPaper(source)}>{t('revise.exam.startPaper')}</Button>
                      </article>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>{t('revise.exam.blankTitle')}</h2>
          <Field id="format" label={t('revise.exam.format')}>
            <select id="format" value={formatId} onChange={(e) => setFormatId(e.target.value)}>
              {formats.map((row) => <option key={row.id} value={row.id}>{row.titre}</option>)}
            </select>
          </Field>
          <div className="actions">
            <Button type="button" disabled={archived || formats.length === 0} onClick={startBlank}>{t('revise.cta.exam')}</Button>
          </div>
        </section>
        <section>
          <h2>{t('revise.exam.history')}</h2>
          {history.length === 0 ? <Empty text={t('revise.exam.none')} /> : (
            <ul className="history-list">
              {history.map((row) => (
                <li key={row.id}>
                  <strong>{row.formatId}</strong>
                  <span>{t('revise.exam.result', { grade: String(row.gradeOn20) })}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    )
  }

  const item = running.items[index]
  return (
    <div>
      <p className="bar">
        <span>{index + 1} / {running.items.length}</span>
        <span>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
        <Button type="button" variant="ghost" onClick={finish}>{t('revise.exam.finish')}</Button>
      </p>
      <Question
        item={item}
        pack={pack}
        reveal={false}
        disabled={archived}
        onAnswer={(answer) => {
          setAnswers((current) => ({ ...current, [item.id]: answer }))
          return { status: 'recorded' }
        }}
        onNext={() => {
          if (index + 1 >= running.items.length) finish()
          else setIndex((i) => i + 1)
        }}
        t={t}
      />
    </div>
  )
}

function Errors({ pack, t }) {
  const [events, setEvents] = useState(null)
  useEffect(() => {
    localEvents(pack.id).then((rows) => {
      setEvents(rows)
      window.dispatchEvent(new Event('kam-revise-errors'))
    })
  }, [pack.id])
  if (!events) return <Skeleton lines={4} />
  const missed = new Set(missedIds(events))
  const items = (pack.pack.items || []).filter((item) => missed.has(String(item.id)))
  if (!items.length) {
    return (
      <div className="errors-page">
        <h1>{t('revise.errorsTitle')}</h1>
        <Empty text={t('revise.errors.none')} />
      </div>
    )
  }
  return (
    <div className="errors-page">
      <h1>{t('revise.errorsTitle')}</h1>
      <ul className="cards">
      {items.map((item) => (
        <li key={item.id}>
          <strong>{item.id}</strong>
          <p dangerouslySetInnerHTML={{ __html: renderMarkdown(item.enonce) }} />
          <p>{publicExplanation(item.explication)}</p>
        </li>
      ))}
    </ul>
    </div>
  )
}

function Library({ pack, t }) {
  const [query, setQuery] = useState('')
  const q = fold(query)
  const focus = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('fiche') : null
  const themes = (pack.pack.themes || []).filter((theme) => fold((theme.titre || '') + (theme.description || '')).includes(q))
  const fiches = (pack.pack.fiches || []).filter((f) => fold(f.titre + f.contenu).includes(q))
  const gloss = (pack.pack.glossaire || []).filter((g) => fold(g.terme + g.definition).includes(q))
  return (
    <div className="library">
      <Photo name="libraryHero" caption={false} className="page-hero-photo" />
      <Field id="search" label={t('revise.search')}>
        <input id="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </Field>
      <h2>{t('revise.exposes')}</h2>
      <ul className="expose-grid">
        {themes.filter((theme) => theme.categorie === 'expose').map((theme) => {
          const shot = EXPOSE_PHOTOS[theme.id]
          return (
            <li key={theme.id}>
              <article className="expose-card static">
                {shot ? <Photo photo={shot} caption={false} className="expose-photo" /> : null}
                <strong>{theme.titre}</strong>
                <p>{theme.description || t('revise.library.noDesc')}</p>
                <Button type="button" variant="ghost" onClick={() => navigate(`/revise/practice?theme=${encodeURIComponent(theme.id)}`)}>{t('revise.cta.practice')}</Button>
              </article>
            </li>
          )
        })}
      </ul>
      <h2>{t('revise.library.themes')}</h2>
      <ul className="expose-grid">
        {themes.filter((theme) => theme.categorie !== 'expose').map((theme) => (
          <li key={theme.id}>
            <article className="expose-card static">
              <strong>{theme.titre}</strong>
              <p>{theme.description || t('revise.library.noDesc')}</p>
              <Button type="button" variant="ghost" onClick={() => navigate(`/revise/practice?theme=${encodeURIComponent(theme.id)}`)}>{t('revise.cta.practice')}</Button>
            </article>
          </li>
        ))}
      </ul>
      <h2>{t('revise.fiches')}</h2>
      {fiches.map((fiche) => (
        <article key={fiche.id} className="record fiche-card" id={fiche.id}>
          <h3>{fiche.titre}{focus === fiche.id ? ` (${t('revise.fiches.open')})` : ''}</h3>
          <div dangerouslySetInnerHTML={{ __html: renderMarkdown(fiche.contenu) }} />
        </article>
      ))}
      <h2>{t('revise.glossary')}</h2>
      <ul className="plain">{gloss.map((g) => <li key={g.terme}><strong>{g.terme}</strong>{' : '}{g.definition}</li>)}</ul>
      <p><a href="/revise/about" onClick={(e) => { e.preventDefault(); navigate('/revise/about') }}>{t('revise.about.link')}</a></p>
    </div>
  )
}

function ReviseSettings({ pack, t, archived, user }) {
  const [form, setForm] = useState({ examAt: '', examLabel: '', scoreCorrect: 0.5, scoreWrong: -1, scoreBlank: 0, dailyGoal: 20, remind: false, remindHour: 19, remindMinute: 0, classDailyGoal: pack.classDailyGoal || 20, timezone: 'Africa/Douala' })
  const [storedZone, setStoredZone] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    api(`/api/revise/settings?subjectId=${pack.id}`).then((row) => {
      setStoredZone(row.timezone || '')
      setForm((f) => ({ ...f, ...row, timezone: row.timezone || 'Africa/Douala', classDailyGoal: pack.classDailyGoal || f.classDailyGoal }))
    }).catch(() => {})
  }, [pack.id])
  return (
    <form className="narrow" onSubmit={async (event) => {
      event.preventDefault()
      const body = { ...form }
      if (!body.timezone) body.timezone = 'Africa/Douala'
      await api(`/api/revise/settings?subjectId=${pack.id}`, { method: 'PUT', body })
      setMessage(t('settings.saved'))
    }}>
      <Field id="timezone" label={t('admin.timezone')}>
        <input id="timezone" value={form.timezone || 'Africa/Douala'} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
      </Field>
      <Field id="examAt" label={t('revise.settings.examAt')}>
        <input id="examAt" type="date" value={form.examAt || ''} onChange={(e) => setForm({ ...form, examAt: e.target.value })} />
      </Field>
      <Field id="examLabel" label={t('revise.settings.examLabel')}>
        <input id="examLabel" value={form.examLabel || ''} onChange={(e) => setForm({ ...form, examLabel: e.target.value })} />
      </Field>
      <Field id="wrong" label={t('revise.settings.wrong')}>
        <input id="wrong" type="number" step="0.1" value={form.scoreWrong} onChange={(e) => setForm({ ...form, scoreWrong: Number(e.target.value) })} />
      </Field>
      <Field id="dailyGoal" label={t('revise.settings.dailyGoal')}>
        <input id="dailyGoal" type="number" min="1" max="200" value={form.dailyGoal || 20} onChange={(e) => setForm({ ...form, dailyGoal: Number(e.target.value) })} />
      </Field>
      <label className="check">
        <input type="checkbox" checked={!!form.remind} onChange={(e) => setForm({ ...form, remind: e.target.checked })} />
        {t('revise.settings.remind')}
      </label>
      <Field id="remindAt" label={t('revise.settings.remindAt')}>
        <input
          id="remindAt"
          type="time"
          value={`${String(form.remindHour ?? 19).padStart(2, '0')}:${String(form.remindMinute ?? 0).padStart(2, '0')}`}
          onChange={(e) => {
            const [hour, minute] = (e.target.value || '19:00').split(':')
            setForm({ ...form, remindHour: Number(hour), remindMinute: Number(minute) })
          }}
        />
      </Field>
      {user.admin ? (
        <Field id="classDailyGoal" label={t('revise.settings.classGoal')}>
          <input id="classDailyGoal" type="number" min="1" max="200" value={form.classDailyGoal || 20} onChange={(e) => setForm({ ...form, classDailyGoal: Number(e.target.value) })} />
        </Field>
      ) : null}
      <p>{message}</p>
      <div className="actions">
        <Button type="submit" disabled={archived}>{t('revise.settings.save')}</Button>
        <Button type="button" variant="ghost" disabled={archived} onClick={async () => { await api('/api/revise/reset', { method: 'POST', body: { subjectId: pack.id } }); setMessage(t('revise.settings.resetOk')) }}>{t('revise.settings.reset')}</Button>
      </div>
    </form>
  )
}

function ImportPack({ t, user, pack }) {
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)
  const [subjectId, setSubjectId] = useState(pack?.id || null)
  const [stats, setStats] = useState(null)
  const [reports, setReports] = useState([])
  if (!user.admin && !pack?.manager) return <Notice error={{ code: 'DROITS' }} />
  useEffect(() => {
    if (!pack?.id) return undefined
    api(`/api/revise/subjects/${pack.id}/stats`).then(setStats).catch(() => {})
    api(`/api/revise/reports?subjectId=${pack.id}`).then(setReports).catch(() => {})
    return undefined
  }, [pack?.id])
  return (
    <div className="narrow">
      <p>{t('revise.import.help')}</p>
      <label className="button file-pick">{t('revise.import.pick')}
      <input className="sr-only" type="file" accept=".json,.zip,.kam.json,.txt,.aiken,.gift,.md,.csv" onChange={async (event) => {
        const file = event.target.files[0]
        if (!file) return
        const name = file.name.toLowerCase()
        if (name.endsWith('.json')) setReport(validatePack(JSON.parse(await file.text())))
        else if (!name.endsWith('.zip')) setReport(validatePack(textToPack(file.name, await file.text())))
        const data = new FormData()
        data.append('file', file)
        try {
          const reply = await api('/api/revise/subjects/import', { method: 'POST', body: data })
          setReport(reply.report)
          setSubjectId(reply.subjectId)
          setError(null)
        } catch (caught) {
          setError(caught)
          if (caught.data?.report) setReport(caught.data.report)
        }
      }} />
      </label>
      {error ? <Notice error={error} /> : null}
      {report ? (
        <div>
          <p>{report.ok ? t('revise.import.ok') : t('revise.import.bad')}</p>
          <ul>{(report.issues || []).map((issue, i) => <li key={i}>{issue.severity}: {issue.path} {issue.message}</li>)}</ul>
          {subjectId && report.ok ? <Button type="button" onClick={async () => { await api(`/api/revise/subjects/${subjectId}/publish`, { method: 'POST', body: { notes: 'import' } }); navigate('/revise') }}>{t('revise.import.publish')}</Button> : null}
        </div>
      ) : null}
      {stats ? (
        <div>
          <h2>{t('revise.stats.title')}</h2>
          <p>{t('revise.stats.body', { reviews: String(stats.reviews7d), errors: String(stats.errors7d), reports: String(stats.openReports), met: String(stats.metGoalToday), students: String(stats.students) })}</p>
        </div>
      ) : null}
      <h2>{t('revise.reports.title')}</h2>
      {reports.length === 0 ? <Empty text={t('revise.reports.none')} /> : (
        <ul className="cards">
          {reports.map((row) => (
            <li key={row.id}>
              <strong>{row.itemId}</strong>
              <p>{row.message}</p>
              {row.resolvedAt ? <p className="quiet">{t('revise.reports.done')}</p> : (
                <Button type="button" onClick={async () => {
                  await api(`/api/revise/reports/${row.id}/resolve`, { method: 'POST', body: {} })
                  setReports((cur) => cur.map((r) => (r.id === row.id ? { ...r, resolvedAt: new Date().toISOString() } : r)))
                }}>{t('revise.reports.resolve')}</Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AttemptReport({ t, pack, title, results, score, cost, comments, generalComment, durationSeconds, themeLabel, onGeneralComment, onAgain }) {
  const graded = results.filter((row) => row.correct === true).length
  const blank = results.filter((row) => row.status === 'blank').length
  const wrong = results.length - graded - blank
  const byTheme = {}
  for (const row of results) {
    const id = row.item.theme
    if (!byTheme[id]) byTheme[id] = { ok: 0, n: 0 }
    byTheme[id].n += 1
    if (row.correct) byTheme[id].ok += 1
  }
  const themeName = (id) => (pack.pack.themes || []).find((theme) => theme.id === id)?.titre || id
  const copyText = copyReport({
    score: graded,
    total: results.length,
    durationSeconds: durationSeconds || 0,
    theme: themeLabel || title,
    rows: results.map((row) => ({
      item: row.item,
      given: row.given || (Array.isArray(row.answer) ? row.answer : []),
      guess: row.guess,
      correct: row.correct,
      comment: comments?.[row.item.id],
    })),
    comments: Object.values(comments || {}),
    generalComment,
  })
  return (
    <div className="bilan">
      <p className="eyebrow">{t('revise.exam.bilanTitle')}</p>
      <h2>{title}</h2>
      {score ? <p className="bilan-score">{t('revise.exam.result', { grade: String(score.grade) })}</p> : <p className="bilan-score">{graded === 1 ? t('revise.practice.summaryOne', { total: String(results.length) }) : t('revise.practice.summary', { n: String(graded), total: String(results.length) })}</p>}
      {durationSeconds != null ? <p className="quiet">{t('revise.report.time', { time: formatDuration(durationSeconds) })} · {themeLabel || title}</p> : null}
      <p className="quiet">{t('revise.exam.bilanLead')}</p>
      <ul className="bilan-stats">
        <li><strong>{graded}</strong><span>{graded === 1 ? t('revise.exam.okOne') : t('revise.exam.ok')}</span></li>
        <li><strong>{wrong}</strong><span>{wrong === 1 ? t('revise.exam.wrongOne') : t('revise.exam.wrong')}</span></li>
        <li><strong>{blank}</strong><span>{t('revise.exam.blank')}</span></li>
      </ul>
      {cost != null ? <p>{t('revise.exam.cost', { cost: String(cost) })}</p> : null}
      <h3>{t('revise.exam.byTheme')}</h3>
      <ul className="theme-bars">
        {Object.entries(byTheme).map(([id, row]) => (
          <li key={id}>
            <span>{themeName(id)}</span>
            <div className="meter hi"><span style={{ width: `${row.n ? Math.round((row.ok / row.n) * 100) : 0}%` }} /></div>
            <em>{row.ok}/{row.n}</em>
          </li>
        ))}
      </ul>
      <ul className="bilan-items">
        {results.map((row, index) => (
          <li key={row.item.id} className={row.correct ? 'ok' : row.status === 'blank' ? 'blank' : 'bad'}>
            <p className="quiet">{index + 1}. {themeName(row.item.theme)}</p>
            <div dangerouslySetInnerHTML={{ __html: renderMarkdown(row.item.enonce) }} />
            <p><strong>{row.correct ? t('revise.correct') : row.status === 'blank' ? t('revise.exam.blank') : t('revise.incorrect')}</strong></p>
            {!row.correct ? (
              <p className="quiet">
                {t('revise.report.yours', { answer: labelsFor(row.item, row.given || []).join(' ; ') || row.guess || t('revise.exam.blank') })}
                {' · '}
                {t('revise.report.expected', { answer: labelsFor(row.item, (row.item.reponses || []).map(String)).join(' ; ') })}
              </p>
            ) : null}
            {publicExplanation(row.item.explication) ? <p dangerouslySetInnerHTML={{ __html: renderMarkdown(publicExplanation(row.item.explication)) }} /> : null}
            {comments?.[row.item.id] ? <p className="quiet">{comments[row.item.id]}</p> : null}
          </li>
        ))}
      </ul>
      {onGeneralComment ? (
        <Field id="general-comment" label={t('revise.comment.general')}>
          <textarea id="general-comment" value={generalComment || ''} onChange={(e) => onGeneralComment(e.target.value)} />
        </Field>
      ) : null}
      <Field id="copy-report" label={t('revise.report.copy')}>
        <textarea id="copy-report" readOnly value={copyText} />
      </Field>
      <div className="actions">
        <Button type="button" onClick={async () => { try { await navigator.clipboard.writeText(copyText) } catch { /* presse-papiers indisponible */ } }}>{t('revise.report.copyAction')}</Button>
        <Button type="button" onClick={onAgain}>{t('revise.cta.again')}</Button>
        <Button type="button" variant="ghost" onClick={() => navigate('/revise')}>{t('revise.exam.back')}</Button>
      </div>
    </div>
  )
}

function About() {
  const { t } = useI18n()
  return (
    <section className="narrow">
      <h2>{t('revise.about.title')}</h2>
      <p>{t('revise.about.body')}</p>
    </section>
  )
}

function originalId(item, displayIndex) {
  return item.choixIds ? item.choixIds[displayIndex] : String(displayIndex)
}

function RevealQuestion({ item, pack, progress, sessionPct, themePct, onAnswer, onNext, t, disabled, comment, onComment, queue, index, done }) {
  const total = secondsFor(item)
  const [choice, setChoice] = useState([])
  const [guess, setGuess] = useState('')
  const [left, setLeft] = useState(total)
  const [result, setResult] = useState(null)
  const [started] = useState(() => Date.now())
  const multi = (item.reponses || []).length > 1
  const choiceRef = useRef(choice)
  const guessRef = useRef(guess)
  const revealedRef = useRef(false)
  choiceRef.current = choice
  guessRef.current = guess

  useEffect(() => {
    window.kamQuizActive = true
    return () => { window.kamQuizActive = false }
  }, [])

  useEffect(() => {
    setChoice([])
    setGuess('')
    setLeft(secondsFor(item))
    setResult(null)
    revealedRef.current = false
  }, [item.id])

  useEffect(() => {
    if (result) return undefined
    const tick = setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000)
    return () => clearInterval(tick)
  }, [item.id, result])

  async function revealNow() {
    if (revealedRef.current) return
    revealedRef.current = true
    const graded = await onAnswer(choiceRef.current, { confidence: 'medium', durationMs: Date.now() - started, guess: guessRef.current })
    setResult(graded)
  }

  useEffect(() => {
    if (left === 0 && !result) revealNow()
  }, [left, result])

  const ready = hasAttempt(choice, guess)

  const letters = ['A', 'B', 'C', 'D', 'E', 'F']
  const clock = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`
  return (
    <article className="qcm-screen">
      <div className="qcm-main">
      <div className="qcm-top">
        <strong>{progress || t('revise.qcmTitle')}</strong>
        <span className="chip timer" role="timer">{clock}</span>
        <button type="button" className="text-button qcm-quit" onClick={() => window.dispatchEvent(new CustomEvent('kam-quiz-leave', { detail: '/revise' }))}>{t('revise.quit')}</button>
      </div>
      <div className="meter"><span style={{ width: `${sessionPct || 0}%` }} /></div>
      <div className="bar qcm-report">
        <span />
        <button type="button" className="text-button" onClick={async () => {
          const message = window.prompt(t('revise.report.prompt'), '')
          if (message) await api('/api/revise/reports', { method: 'POST', body: { subjectId: pack.id, itemId: item.id, message } })
        }}>{t('revise.report')}</button>
      </div>
      <section className="card qcm-card">
        <span className="chip">{t('revise.delayedShort')}</span>
        <div className="qcm-enonce" dangerouslySetInnerHTML={{ __html: renderMarkdown(item.enonce) }} />
        <div className="choice-list">
          {item.choix.map((label, i) => {
            const id = originalId(item, i)
            const checked = choice.includes(id)
            const expected = (item.reponses || []).map(String).includes(id)
            const state = result ? (expected ? ' ok' : checked ? ' bad' : '') : (checked ? ' picked' : '')
            return (
              <button
                key={id}
                type="button"
                className={`choice-card${state}`}
                disabled={!!result || disabled}
                onClick={() => {
                  if (result) return
                  if (multi) setChoice((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
                  else setChoice([id])
                }}
              >
                <span>{letters[i]}. </span>
                <span className="choice-label" dangerouslySetInnerHTML={{ __html: renderMarkdown(label) }} />
                {result && expected ? <span className="choice-mark ok"><Check size={16} /> {t('revise.correct')}</span> : null}
                {result && checked && !expected ? <span className="choice-mark bad"><X size={16} /> {t('revise.incorrect')}</span> : null}
              </button>
            )
          })}
        </div>
        {result ? (
          <p className="reveal-box">{publicExplanation(item.explication) || t('revise.corrige.' + (item.corrige?.statut || 'officiel'))}</p>
        ) : null}
      </section>
      {result ? (
        <div className="comment-inline">
          <Field id={`comment-${item.id}`} label={t('revise.commentShort')}>
            <textarea id={`comment-${item.id}`} placeholder={t('revise.commentPlaceholder')} value={comment} onChange={(e) => onComment(e.target.value)} />
          </Field>
        </div>
      ) : null}
      {!result ? (
        <Button type="button" className="block" disabled={disabled || !ready} onClick={revealNow}>{t('revise.validateAnswer')}</Button>
      ) : (
        <Button type="button" className="block" onClick={onNext}>{t('revise.nextQuestion')}</Button>
      )}
      <p className="quiet center">{t('revise.shuffleNote')}</p>
      </div>
      <aside className="qcm-side">
        <article className="card">
          <h2>{t('revise.commentTitle')}</h2>
          <textarea placeholder={t('revise.commentPlaceholder')} value={comment} onChange={(e) => onComment(e.target.value)} />
          <button type="button" className="button dark block">{t('revise.saveNote')}</button>
        </article>
        <article className="card">
          <h2>{t('revise.quickNav', { n: String((queue || [item]).length) })}</h2>
          <div className="q-grid">
            {(queue || [item]).map((row, i) => {
              const answered = done?.[i]
              const tone = answered ? (answered.correct ? ' done' : ' bad') : ''
              return <span key={row.id} className={`q-dot${tone}${i === index ? ' now' : ''}`}>{i + 1}</span>
            })}
          </div>
          <p className="quiet">{(queue || [item]).length === 1 ? t('revise.quickCountOne') : t('revise.quickCount', { n: String((queue || [item]).length) })}</p>
          <p className="quiet">{t('revise.keyHints')}</p>
        </article>
      </aside>
    </article>
  )
}

function Question({ item, pack, progress, sessionPct, themePct, reveal, onAnswer, onNext, t, disabled }) {
  const [choice, setChoice] = useState(item.type === 'qcm' ? [] : '')
  const [result, setResult] = useState(null)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [started] = useState(() => Date.now())
  const [confidence, setConfidence] = useState('medium')

  useEffect(() => {
    setChoice(item.type === 'qcm' ? [] : '')
    setResult(null)
    setOpen(false)
    setConfidence('medium')
  }, [item.id])

  async function submit() {
    const graded = await onAnswer(item.type === 'qcm' ? choice : choice, { confidence, durationMs: Date.now() - started })
    setResult(graded)
    if (!reveal) onNext()
  }

  return (
    <article className="stack question-card">
      {progress ? <p className="quiet">{progress}</p> : null}
      {sessionPct != null ? (
        <div className="session-meter">
          <div className="meter hi"><span style={{ width: `${sessionPct}%` }} /></div>
          {themePct != null ? <small>{t('revise.mastery', { value: String(themePct) })}</small> : null}
        </div>
      ) : null}
      <div dangerouslySetInnerHTML={{ __html: renderMarkdown(item.enonce) }} />
      {item.type === 'qcm' ? (
        <ul className="plain">
          {item.choix.map((label, i) => {
            const id = originalId(item, i)
            return (
            <li key={id}>
              <label className="check">
                <input
                  type={item.reponses?.length > 1 ? 'checkbox' : 'radio'}
                  name={item.id}
                  checked={item.reponses?.length > 1 ? choice.includes(id) : choice[0] === id}
                  onChange={() => {
                    if (item.reponses?.length > 1) {
                      setChoice((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
                    } else setChoice([id])
                  }}
                />
                <span dangerouslySetInnerHTML={{ __html: renderMarkdown(label) }} />
              </label>
            </li>
            )
          })}
        </ul>
      ) : item.type === 'vrai_faux' ? (
        <div className="actions">
          <Button type="button" variant="ghost" onClick={() => setChoice(true)}>{t('revise.true')}</Button>
          <Button type="button" variant="ghost" onClick={() => setChoice(false)}>{t('revise.false')}</Button>
        </div>
      ) : item.type === 'ouverte' ? (
        <textarea value={choice} onChange={(e) => setChoice(e.target.value)} />
      ) : (
        <input value={choice} onChange={(e) => setChoice(e.target.value)} />
      )}
      {result && reveal ? (
        <div className={`banner ${result.correct ? 'ok' : ''}`}>
          <p><StatusWord ok={result.correct} t={t} /></p>
          {item.corrige?.statut === 'discute' ? <p>{t('revise.discussed')}</p> : null}
          <p>{t('revise.corrige.' + (item.corrige?.statut || 'officiel'))}</p>
          {open ? <p>{publicExplanation(item.explication)}</p> : <button type="button" className="text-button" onClick={() => setOpen(true)}>{t('revise.explain')}</button>}
          {item.fiche ? (
            <p>
              <a href={`/revise/library?fiche=${encodeURIComponent(item.fiche)}`} onClick={(e) => { e.preventDefault(); navigate(`/revise/library?fiche=${encodeURIComponent(item.fiche)}`) }}>{t('revise.seeFiche')}</a>
            </p>
          ) : null}
        </div>
      ) : null}
      {reveal && !result ? (
        <Field id={`conf-${item.id}`} label={t('revise.confidence')}>
          <select id={`conf-${item.id}`} value={confidence} onChange={(e) => setConfidence(e.target.value)}>
            <option value="low">{t('revise.confidence.low')}</option>
            <option value="medium">{t('revise.confidence.medium')}</option>
            <option value="high">{t('revise.confidence.high')}</option>
          </select>
        </Field>
      ) : null}
      <div className="actions">
        {!result || !reveal ? <Button type="button" disabled={disabled} onClick={submit}>{t('revise.submit')}</Button> : <Button type="button" onClick={onNext}>{t('revise.next')}</Button>}
        <button type="button" className="text-button" onClick={async () => {
          const message = window.prompt(t('revise.report.prompt'), note)
          if (message) await api('/api/revise/reports', { method: 'POST', body: { subjectId: pack.id, itemId: item.id, message } })
        }}>{t('revise.report')}</button>
      </div>
    </article>
  )
}

function Mastery({ pack, t }) {
  const [events, setEvents] = useState([])
  useEffect(() => {
    localEvents(pack.id).then((rows) => {
      setEvents(rows)
      window.dispatchEvent(new Event('kam-revise-errors'))
    })
  }, [pack.id])
  const items = pack.pack.items || []
  const themes = (pack.pack.themes || []).filter((theme) => theme.categorie !== 'famille')
  return (
    <section>
      <h2>{t('revise.nav.mastery')}</h2>
      <ul className="theme-bars">
        {themes.map((theme) => {
          const pool = items.filter((item) => item.theme === theme.id)
          const seen = new Set(events.filter((e) => pool.some((item) => item.id === e.item_id)).map((e) => e.item_id))
          const pct = pool.length ? Math.round((seen.size / pool.length) * 100) : 0
          return (
            <li key={theme.id}>
              <span>{theme.titre}</span>
              <div className="meter"><span style={{ width: `${pct}%` }} /></div>
              <em>{pct} %</em>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function ReportQuestion({ pack, t }) {
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const item = (pack.pack.items || [])[0]
  return (
    <form className="narrow" onSubmit={async (event) => {
      event.preventDefault()
      if (!item || !message.trim()) return
      await api('/api/revise/reports', { method: 'POST', body: { subjectId: pack.id, itemId: item.id, message } })
      setDone(true)
    }}>
      <h2>{t('revise.report')}</h2>
      <Field id="report-msg" label={t('revise.report.prompt')}>
        <textarea id="report-msg" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <Button type="submit">{t('revise.report')}</Button>
      {done ? <p className="ok">{t('feedback.sent')}</p> : null}
    </form>
  )
}

function StatusWord({ ok, t }) {
  return (
    <span className="status">
      {ok ? t('revise.correct') : t('revise.incorrect')}
    </span>
  )
}

function fold(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
