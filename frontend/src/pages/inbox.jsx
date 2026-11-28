import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatWhen } from '../format.js'
import { useI18n } from '../i18n.js'
import { Button, Empty, Notice, Skeleton, Status } from '../ui.jsx'

export function Inbox({ zone, onRead }) {
  const { t } = useI18n()
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  async function reload() {
    setRows(await api('/api/inbox'))
  }

  useEffect(() => {
    let live = true
    reload().catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [])

  async function mark(id) {
    setError(null)
    try {
      await api(`/api/inbox/${id}/read`, { method: 'POST', body: {} })
      await reload()
      if (onRead) onRead()
    } catch (caught) {
      setError(caught)
    }
  }

  if (!rows && !error) return <Skeleton />
  return (
    <section className="rise">
      <h1>{t('inbox.title')}</h1>
      <Notice error={error} zone={zone} />
      {rows && rows.length === 0 ? <Empty text={t('inbox.empty')} /> : (
        <ul className="cards">
          {(rows || []).map((item) => (
            <li key={item.id} className={item.read ? 'read' : 'unread'}>
              <Status kind={item.read ? 'present' : 'busy'} />
              <strong>{item.title}</strong>
              <p>{item.body}</p>
              <span>{formatWhen(item.sentAt, zone)}</span>
              <span>{item.read ? t('inbox.read') : t('inbox.unread')}</span>
              {item.read ? null : <Button type="button" variant="ghost" onClick={() => mark(item.id)}>{t('inbox.mark')}</Button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
