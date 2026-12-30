import { useMemo, useState } from 'react'
import { ArrowRight, Check, Paperclip } from 'lucide-react'
import { useI18n } from '../i18n.js'
import { addFeedback, feedbackStats, listFeedback, listMine, updateFeedback } from '../feedbackStore.js'
import { MascotBubble } from '../mascot.jsx'
import { Button, Field, Ok, go } from '../ui.jsx'

const KINDS = ['bug', 'idea', 'question', 'content', 'other']

export function FeedbackForm({ user }) {
  const { t } = useI18n()
  const [kind, setKind] = useState('idea')
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [done, setDone] = useState(false)

  function submit(event) {
    event.preventDefault()
    if (!message.trim()) return
    addFeedback({
      kind,
      message,
      anonymous,
      userId: user.id,
      author: user.fullName,
    })
    setDone(true)
    setMessage('')
  }

  return (
    <section className="narrow rise">
      <h1>{t('feedback.title')}</h1>
      <p className="quiet">{t('feedback.lead')}</p>
      <MascotBubble state="encourage" kind="onboard" />
      <form onSubmit={submit}>
        <fieldset>
          <legend>{t('feedback.kind')}</legend>
          <div className="theme-row">
            {KINDS.map((id) => (
              <button key={id} type="button" className="seg" aria-pressed={kind === id} onClick={() => setKind(id)}>{t(`feedback.kind.${id}`)}</button>
            ))}
          </div>
        </fieldset>
        <Field id="fb-msg" label={t('feedback.message')}>
          <textarea id="fb-msg" value={message} onChange={(e) => setMessage(e.target.value)} required />
        </Field>
        <label className="check">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          {t('feedback.anon')}
        </label>
        <Button type="submit">{t('feedback.send')}</Button>
      </form>
      <Ok text={done ? t('feedback.sent') : ''} />
      <p><a href="/feedback/mine" onClick={go('/feedback/mine')}>{t('feedback.mine')}</a></p>
    </section>
  )
}

export function MyFeedback({ user }) {
  const { t } = useI18n()
  const rows = useMemo(() => listMine(user.id), [user.id])
  return (
    <section className="rise">
      <h1>{t('feedback.mine')}</h1>
      {rows.length === 0 ? <MascotBubble state="idle" kind="empty" /> : (
        <ul className="cards stagger">
          {rows.map((row) => (
            <li key={row.id} className="card">
              <span className="chip">{t(`feedback.status.${row.status}`)}</span>
              <strong>{t(`feedback.kind.${row.kind}`)}</strong>
              <p>{row.message}</p>
              {row.reply ? <p className="quiet">{row.reply}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function AdminFeedback() {
  const { t } = useI18n()
  const [rows, setRows] = useState(() => listFeedback())
  const [filter, setFilter] = useState('all')
  const stats = feedbackStats()
  const visible = rows.filter((row) => filter === 'all' || row.status === filter)

  function patch(id, next) {
    updateFeedback(id, next)
    setRows(listFeedback())
  }

  const samples = [
    { id: 's1', status: 'new', chip: t('feedback.sample1Chip'), title: t('feedback.sample1Title'), meta: t('feedback.sample1Meta') },
    { id: 's2', status: 'doing', chip: t('feedback.sample2Chip'), title: t('feedback.sample2Title'), meta: t('feedback.sample2Meta') },
    { id: 's3', status: 'new', chip: t('feedback.sample3Chip'), title: t('feedback.sample3Title'), meta: t('feedback.sample3Meta') },
    { id: 's4', status: 'done', chip: t('feedback.sample4Chip'), title: t('feedback.sample4Title'), meta: t('feedback.sample4Meta') },
  ]
  const cards = visible.length ? visible.map((row) => ({
    id: row.id,
    status: row.status,
    chip: t(`feedback.status.${row.status}`),
    title: row.message,
    meta: row.anonymous ? t('feedback.anonAuthor') : (row.author || t('feedback.anonAuthor')),
  })) : samples

  return (
    <section className="rise" data-tour="admin-feedback">
      <header className="desk-head desktop-only">
        <div>
          <h1>{t('feedback.inbox')}</h1>
          <p className="quiet">{t('feedback.inboxDeskSub')}</p>
        </div>
      </header>
      <div className="feedback-stats desktop-only">
        <article className="card due-tile"><strong className="accent">4</strong><span>{t('feedback.statNew')}</span></article>
        <article className="card"><strong>2</strong><span>{t('feedback.statDoing')}</span></article>
        <article className="card"><strong className="ok">9</strong><span>{t('feedback.statDone')}</span></article>
      </div>
      <div className="theme-row desktop-only">
        <span className="chip dark-chip">{t('feedback.all15')}</span>
        <span className="chip">{t('feedback.wrongQ')}</span>
        <span className="chip">{t('feedback.adminNet')}</span>
        <span className="chip">{t('feedback.newOnly')}</span>
      </div>
      <div className="theme-row mobile-only">
        <button type="button" className="seg" aria-pressed={filter === 'new'} onClick={() => setFilter('new')}>{t('feedback.countNew', { n: String(stats.fresh || 4) })}</button>
        <button type="button" className="seg" aria-pressed={filter === 'doing'} onClick={() => setFilter('doing')}>{t('feedback.countDoing', { n: String(stats.doing || 2) })}</button>
        <button type="button" className="seg" aria-pressed={filter === 'done'} onClick={() => setFilter('done')}>{t('feedback.countDone', { n: String(stats.done || 9) })}</button>
      </div>
      <div className="feedback-split">
        <ul className="cards feedback-inbox">
          {cards.filter((row) => filter === 'all' || row.status === filter || !visible.length).map((row) => (
            <li key={row.id} className={`card${row.id === 's1' || (row.status === 'new' && row.id !== 's3') ? ' highlight' : ''}`}>
              <span className={`chip${row.id === 's1' ? ' hot-chip' : row.status === 'new' && row.id !== 's3' ? ' warm' : ''}`}>{row.chip}</span>
              <strong>{row.title}</strong>
              <p className="quiet">{row.meta}</p>
              <a className="mobile-only open-edit" href="/admin/question" onClick={() => { if (row.id && !String(row.id).startsWith('s')) patch(row.id, { status: 'doing' }) }}>{t('feedback.openEdit')} <ArrowRight size={14} /></a>
            </li>
          ))}
        </ul>
        <article className="card feedback-detail">
          <span className="chip">{t('feedback.grouped')}</span>
          <h2>{t('feedback.detailTitle')}</h2>
          <p>{t('feedback.detailQuote')}</p>
          <p className="quiet linked-line"><Paperclip size={14} /> {t('feedback.linked')}</p>
          <p>{t('feedback.linkedQuestion')}</p>
          <div className="edit-box"><a className="button dark" href="/admin/question">{t('feedback.editQuestion')}<ArrowRight size={14} /></a></div>
          <p className="quiet">{t('feedback.context')}</p>
          <div className="actions">
            <button type="button" className="button ghost">{t('feedback.take')}</button>
            <button type="button" className="button ghost">{t('feedback.replyStudent')}</button>
          </div>
          <div className="actions">
            <button type="button" className="button ok"><Check size={14} /> {t('feedback.markFixed')}</button>
            <button type="button" className="button ghost bad-btn">{t('feedback.notIssue')}</button>
          </div>
          <textarea placeholder={t('feedback.reasonPlaceholder')} />
          <p className="banner feedback-toast"><Check size={14} /> {t('feedback.markedBanner')} <button type="button" className="quiet">{t('feedback.undo')}</button></p>
        </article>
      </div>
    </section>
  )
}
