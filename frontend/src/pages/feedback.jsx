import { useMemo, useState } from 'react'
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

  return (
    <section className="rise" data-tour="admin-feedback">
      <h1>{t('feedback.inbox')}</h1>
      <div className="bento admin stagger">
        <article className="card"><strong>{stats.fresh}</strong><p>{t('feedback.status.new')}</p></article>
        <article className="card"><strong>{stats.doing}</strong><p>{t('feedback.status.doing')}</p></article>
        <article className="card"><strong>{stats.done}</strong><p>{t('feedback.status.done')}</p></article>
        <article className="card"><strong>{stats.total}</strong><p>{t('feedback.total')}</p></article>
      </div>
      <div className="theme-row">
        {['all', 'new', 'doing', 'done'].map((id) => (
          <button key={id} type="button" className="seg" aria-pressed={filter === id} onClick={() => setFilter(id)}>{t(`feedback.filter.${id}`)}</button>
        ))}
      </div>
      <ul className="cards">
        {visible.map((row) => (
          <li key={row.id} className="card">
            <span className="chip">{t(`feedback.status.${row.status}`)}</span>
            <strong>{row.anonymous ? t('feedback.anonAuthor') : (row.author || t('feedback.anonAuthor'))}</strong>
            <p>{row.message}</p>
            <Field id={`reply-${row.id}`} label={t('feedback.reply')}>
              <textarea id={`reply-${row.id}`} defaultValue={row.reply} onBlur={(e) => patch(row.id, { reply: e.target.value })} />
            </Field>
            <div className="actions">
              <Button type="button" variant="ghost" onClick={() => patch(row.id, { status: 'doing' })}>{t('feedback.markDoing')}</Button>
              <Button type="button" onClick={() => patch(row.id, { status: 'done' })}>{t('feedback.markDone')}</Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
