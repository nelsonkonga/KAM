import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatWhen } from '../format.js'
import { useI18n } from '../i18n.js'
import { collapseInbox } from '../inboxView.js'
import { Button, Empty, Notice, Photo, Skeleton } from '../ui.jsx'

export function Inbox({ zone, onRead }) {
  const { t } = useI18n()
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function reload() {
    setRows(await api('/api/inbox'))
  }

  useEffect(() => {
    let live = true
    reload().catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [])

  async function mark(id) {
    await api(`/api/inbox/${id}/read`, { method: 'POST', body: {} })
  }

  async function markGroup(item) {
    setError(null)
    try {
      for (const id of item.ids || [item.id]) await mark(id)
      await reload()
      if (onRead) onRead()
    } catch (caught) {
      setError(caught)
    }
  }

  async function markAll() {
    setError(null)
    setBusy(true)
    try {
      try {
        await api('/api/inbox/read', { method: 'POST', body: { all: true } })
      } catch {
        await api('/api/inbox/read-all', { method: 'POST', body: {} })
      }
      await reload()
      if (onRead) onRead()
    } catch {
      try {
        await markLoaded()
        await reload()
        if (onRead) onRead()
      } catch (caught) {
        setError(caught)
      }
    } finally {
      setBusy(false)
    }
  }

  async function markLoaded() {
    const batch = (rows || []).filter((item) => !item.read)
    for (const item of batch) {
      await api(`/api/inbox/${item.id}/read`, { method: 'POST', body: {} })
    }
  }

  if (!rows && !error) return <Skeleton />
  const visible = collapseInbox(rows || [], t).slice().sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1
    return String(b.sentAt || '').localeCompare(String(a.sentAt || ''))
  })
  const unread = visible.filter((item) => !item.read).length
  return (
    <section className="inbox-page rise" data-tour="inbox">
      <Photo name="inboxHero" caption={false} className="page-hero-photo" />
      <header className="inbox-head">
        <div>
          <p className="eyebrow">{t('inbox.kicker')}</p>
          <h1>{t('inbox.title')}</h1>
          <p className="quiet">{t('inbox.summary', { n: String(unread) })}</p>
        </div>
        {unread > 0 ? (
          <Button type="button" onClick={markAll} disabled={busy}>{t('inbox.markAll')}</Button>
        ) : null}
      </header>
      <Notice error={error} zone={zone} />
      {rows && rows.length === 0 ? (
        <Empty text={t('inbox.empty')} />
      ) : (
        <ul className="inbox-list">
          {visible.map((item) => (
            <li key={item.id} className={item.read ? 'read' : 'unread'}>
              <div className="inbox-copy">
                <strong>{item.title}</strong>
                <p>{item.body}</p>
                <div className="inbox-meta">
                  <time dateTime={item.sentAt}>{formatWhen(item.sentAt, zone)}</time>
                  {item.pinned ? <span className="chip">{t('inbox.pinned')}</span> : null}
                  <span className={item.read ? 'tag-read' : 'tag-unread'}>{item.read ? t('inbox.read') : t('inbox.unread')}</span>
                </div>
              </div>
              {item.read ? null : (
                <Button type="button" variant="ghost" onClick={() => markGroup(item)}>{t('inbox.mark')}</Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
