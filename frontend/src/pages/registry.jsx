import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatWhen } from '../format.js'
import { eventText, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Button, Empty, Field, Notice, Ok, Skeleton } from '../ui.jsx'

export function Registry({ zone }) {
  const { t } = useI18n()
  const [rows, setRows] = useState(null)
  const [people, setPeople] = useState({})
  const [error, setError] = useState(null)

  useEffect(() => {
    let live = true
    Promise.all([api('/api/registry'), api('/api/class/students').catch(() => [])])
      .then(([data, students]) => {
        if (!live) return
        setRows(data)
        setPeople(Object.fromEntries((students || []).map((student) => [String(student.id), student.fullName])))
      })
      .catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [])

  if (!rows && !error) return <Skeleton />
  return (
    <section className="rise registry-page">
      <h1>{t('registry.title')}</h1>
      <Notice error={error} zone={zone} />
      {rows && rows.length === 0 ? <Empty text={t('registry.empty')} /> : (
        <ul className="cards">
          {(rows || []).map((row) => (
            <li key={row.id}>
              <a href={`/registry/${row.id}`} onClick={(event) => open(event, `/registry/${row.id}`)}>
                <strong>{eventText(row.eventType)}</strong>
                <span>{t('registry.entry', { id: row.id })}</span>
                <span>{Number(row.actorId) === 0 ? t('registry.system') : (people[String(row.actorId)] || t('registry.actor', { id: row.actorId }))}</span>
                <span>{formatWhen(row.occurredAt, zone)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function RegistryEntry({ id, user, zone }) {
  const { t } = useI18n()
  const [row, setRow] = useState(null)
  const [error, setError] = useState(null)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')

  async function reload() {
    setRow(await api(`/api/registry/${id}`))
  }

  useEffect(() => {
    let live = true
    reload().catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [id])

  async function reopen(event) {
    event.preventDefault()
    setError(null)
    try {
      await api(`/api/registry/${id}/reopen`, { method: 'POST', body: { reason } })
      setMessage(t('settings.saved'))
      await reload()
    } catch (caught) {
      setError(caught)
    }
  }

  let payload = ''
  if (row && row.payload) {
    try {
      payload = JSON.stringify(JSON.parse(row.payload), null, 2)
    } catch {
      payload = String(row.payload)
    }
  }

  return (
    <section className="narrow rise">
      <h1>{t('registry.entry', { id })}</h1>
      <Notice error={error} zone={zone} />
      <Ok text={message} />
      {row ? (
        <>
          <p>{eventText(row.eventType)}</p>
          <p>{Number(row.actorId) === 0 ? t('registry.system') : t('registry.actor', { id: row.actorId })}</p>
          <p>{formatWhen(row.occurredAt, zone)}</p>
          <h2>{t('registry.payload')}</h2>
          <pre className="record">{payload}</pre>
        </>
      ) : error ? null : <Skeleton />}
      {user.owner ? (
        <form onSubmit={reopen}>
          <Field id="reopen" label={t('registry.reason')}>
            <input id="reopen" value={reason} onChange={(event) => setReason(event.target.value)} required />
          </Field>
          <Button type="submit">{t('registry.reopen')}</Button>
        </form>
      ) : null}
    </section>
  )
}

export function Expired({ user }) {
  const { t } = useI18n()
  const [entryId, setEntryId] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')

  async function reopen(event) {
    event.preventDefault()
    setError(null)
    try {
      await api(`/api/registry/${entryId}/reopen`, { method: 'POST', body: { reason } })
      setMessage(t('settings.saved'))
      navigate(`/registry/${entryId}`)
    } catch (caught) {
      setError(caught)
    }
  }

  return (
    <section className="narrow rise">
      <h1>{t('state.expired')}</h1>
      <p>{t('state.expiredHelp')}</p>
      <Notice error={error} />
      <Ok text={message} />
      {user.owner ? (
        <form onSubmit={reopen}>
          <Field id="entry" label={t('registry.lookup')}>
            <input id="entry" value={entryId} onChange={(event) => setEntryId(event.target.value)} required />
          </Field>
          <Field id="reason" label={t('registry.reason')}>
            <input id="reason" value={reason} onChange={(event) => setReason(event.target.value)} required />
          </Field>
          <Button type="submit">{t('registry.reopen')}</Button>
        </form>
      ) : null}
    </section>
  )
}

function open(event, path) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  navigate(path)
}
