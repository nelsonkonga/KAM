import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatWhen } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Button, Empty, Field, Notice, Ok, Skeleton, Status } from '../ui.jsx'

export function Groups({ user }) {
  const { t } = useI18n()
  const [groups, setGroups] = useState(null)
  const [changes, setChanges] = useState([])
  const [students, setStudents] = useState([])
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [duration, setDuration] = useState(4)
  const [picked, setPicked] = useState([])

  useEffect(() => {
    let live = true
    Promise.all([api('/api/groups'), api('/api/group-changes'), api('/api/class/students')])
      .then(([groupRows, changeRows, people]) => {
        if (!live) return
        setGroups(groupRows)
        setChanges(changeRows)
        setStudents(people.filter((person) => person.active))
        setPicked([user.id])
      })
      .catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [user.id])

  function toggle(id) {
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  async function propose(event) {
    event.preventDefault()
    setError(null)
    try {
      const created = await api('/api/groups', {
        method: 'POST',
        body: { name, memberIds: picked, typicalDurationBlocks: Number(duration) },
      })
      setMessage(t('groups.created'))
      navigate(`/groups/${created.id}`)
    } catch (caught) {
      setError(caught)
    }
  }

  if (!groups && !error) return <Skeleton lines={4} />

  return (
    <section className="rise" data-tour="groups">
      <h1>{t('groups.title')}</h1>
      <p><a href="/votes">{t('nav.votes')}</a> · <a href="/registry">{t('nav.registry')}</a></p>
      <Notice error={error} />
      <Ok text={message} />
      {groups && groups.length === 0 ? <Empty text={t('groups.empty')} /> : (
        <ul className="cards">
          {(groups || []).map((group) => (
            <li key={group.id}>
              <a href={`/groups/${group.id}`} onClick={(event) => open(event, `/groups/${group.id}`)}>
                <strong>{group.name}</strong>
                <span>{kindText(group.status)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <h2>{t('groups.members')}</h2>
      {students.length === 0 ? <p>{t('state.empty')}</p> : (
        <ul className="cards">
          {students.map((person) => (
            <li key={person.id} className="card member-card"><strong>{person.fullName}</strong><span className="quiet">{person.matricule || ''}</span></li>
          ))}
        </ul>
      )}
      <h2>{t('groups.changes')}</h2>
      {changes.length === 0 ? <p>{t('state.empty')}</p> : (
        <ul className="cards">
          {changes.map((change) => (
            <li key={change.id}>
              <a href={`/changes/${change.id}`} onClick={(event) => open(event, `/changes/${change.id}`)}>
                <strong>{change.studentName}</strong>
                <span>{change.fromGroupName || t('common.empty')} → {change.toGroupName}</span>
                <span>{kindText(change.status)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <h2>{t('groups.propose')}</h2>
      <form onSubmit={propose} className="narrow">
        <Field id="gname" label={t('groups.name')}>
          <input id="gname" value={name} onChange={(event) => setName(event.target.value)} required />
        </Field>
        <Field id="gduration" label={t('groups.duration')}>
          <input id="gduration" type="number" value={duration} onChange={(event) => setDuration(event.target.value)} required />
        </Field>
        <fieldset>
          <legend>{t('groups.members')}</legend>
          {students.map((student) => (
            <label key={student.id} className="check">
              <input type="checkbox" checked={picked.includes(student.id)} onChange={() => toggle(student.id)} />
              <span>{student.fullName}</span>
            </label>
          ))}
        </fieldset>
        <Button type="submit">{t('groups.submit')}</Button>
      </form>
    </section>
  )
}

export function GroupDetail({ id, user, zone }) {
  const { t } = useI18n()
  const [group, setGroup] = useState(null)
  const [groups, setGroups] = useState([])
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState('')
  const [studentId, setStudentId] = useState('')

  async function reload() {
    const [detail, list] = await Promise.all([api(`/api/groups/${id}`), api('/api/groups')])
    setGroup(detail)
    setGroups(list.filter((item) => item.status === 'validated' && String(item.id) !== String(id)))
  }

  useEffect(() => {
    let live = true
    reload().catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [id])

  async function act(path, body) {
    setError(null)
    try {
      await api(path, { method: 'POST', body: body || {} })
      setMessage(t('settings.saved'))
      await reload()
    } catch (caught) {
      setError(caught)
    }
  }

  async function change(event) {
    event.preventDefault()
    setError(null)
    try {
      const created = await api('/api/group-changes', {
        method: 'POST',
        body: { fromGroupId: Number(id), toGroupId: Number(target) },
      })
      navigate(`/changes/${created.id}`)
    } catch (caught) {
      setError(caught)
    }
  }

  if (!group && !error) return <Skeleton />
  if (!group) return <Notice error={error} zone={zone} />
  const me = (group.members || []).find((member) => member.id === user.id)
  const chief = me && me.role === 'chief'

  return (
    <section className="rise">
      <p className="eyebrow">{kindText(group.status)}</p>
      <h1>{group.name}</h1>
      <Notice error={error} zone={zone} />
      <Ok text={message} />
      <h2>{t('groups.members')}</h2>
      <ul className="plain">
        {(group.members || []).map((member) => (
          <li key={member.id} className="row-line">
            <span>{member.fullName}</span>
            <span>{t(`role.${member.role}`)}</span>
            {chief && member.role !== 'chief' ? (
              <Button type="button" variant="ghost" onClick={() => act(`/api/groups/${id}/members/${member.id}/remove`, { reason })}>{t('groups.removeMember')}</Button>
            ) : null}
          </li>
        ))}
      </ul>
      {user.admin && group.status === 'proposed' ? (
        <div className="actions">
          <Button type="button" onClick={() => act(`/api/groups/${id}/validate`)}>{t('groups.validate')}</Button>
          <Button type="button" variant="danger" onClick={() => act(`/api/groups/${id}/refuse`)}>{t('groups.refuse')}</Button>
        </div>
      ) : null}
      {chief ? (
        <form className="narrow" onSubmit={(event) => { event.preventDefault(); act(`/api/groups/${id}/deputies`, { studentId: Number(studentId) }) }}>
          <Field id="who" label={t('groups.deputy')}>
            <select id="who" value={studentId} onChange={(event) => setStudentId(event.target.value)} required>
              <option value="" />
              {(group.members || []).filter((member) => member.role !== 'chief').map((member) => (
                <option key={member.id} value={member.id}>{member.fullName}</option>
              ))}
            </select>
          </Field>
          <Field id="reason" label={t('meeting.reason')}>
            <input id="reason" value={reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
          <div className="actions">
            <Button type="submit">{t('groups.deputy')}</Button>
            <Button type="button" variant="ghost" onClick={() => studentId && api(`/api/groups/${id}/deputies/${studentId}`, { method: 'DELETE' }).then(reload).catch(setError)}>{t('groups.removeDeputy')}</Button>
            <Button type="button" variant="ghost" onClick={() => act(`/api/groups/${id}/attendance-taker`, { studentId: Number(studentId) })}>{t('groups.taker')}</Button>
            <Button type="button" variant="ghost" onClick={() => act(`/api/groups/${id}/successor`, { studentId: Number(studentId) })}>{t('groups.successor')}</Button>
            <Button type="button" variant="ghost" onClick={() => act(`/api/groups/${id}/chief-unreachable`)}>{t('groups.unreachable')}</Button>
          </div>
        </form>
      ) : null}
      {me ? (
        <form onSubmit={change} className="narrow">
          <h2>{t('groups.change')}</h2>
          <Field id="to" label={t('groups.to')}>
            <select id="to" value={target} onChange={(event) => setTarget(event.target.value)} required>
              <option value="" />
              {groups.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </Field>
          <Button type="submit">{t('groups.change')}</Button>
        </form>
      ) : null}
    </section>
  )
}

export function ChangeDetail({ id, user, zone }) {
  const { t } = useI18n()
  const [change, setChange] = useState(null)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')

  async function reload() {
    setChange(await api(`/api/group-changes/${id}`))
  }

  useEffect(() => {
    let live = true
    reload().catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [id])

  async function post(path) {
    setError(null)
    try {
      await api(path, { method: 'POST', body: {} })
      setMessage(t('settings.saved'))
      await reload()
    } catch (caught) {
      setError(caught)
    }
  }

  if (!change && !error) return <Skeleton />
  if (!change) return <Notice error={error} zone={zone} />
  const conflicts = change.conflicts || []

  return (
    <section className="narrow rise">
      <h1>{t('groups.change')}</h1>
      <p>{kindText(change.status)}</p>
      <Notice error={error} zone={zone} />
      <Ok text={message} />
      <h2>{t('groups.conflicts')}</h2>
      {conflicts.length === 0 ? <p><Status kind="free" /> {t('groups.noConflicts')}</p> : (
        <ul className="plain">
          {conflicts.map((item) => (
            <li key={item.meetingId} className="row-line">
              <Status kind="conflict" />
              <span>{item.groupName}</span>
              <span>{t('common.range', { start: formatWhen(item.startsAt, zone), end: formatWhen(item.endsAt, zone) })}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        <Button type="button" onClick={() => post(`/api/group-changes/${id}/agree-departure`)}>{t('groups.agreeDeparture')}</Button>
        <Button type="button" onClick={() => post(`/api/group-changes/${id}/agree-arrival`)}>{t('groups.agreeArrival')}</Button>
        {change.studentId === user.id ? (
          <Button type="button" onClick={() => post(`/api/group-changes/${id}/confirm`)}>{t('groups.confirm')}</Button>
        ) : null}
      </div>
    </section>
  )
}

function open(event, path) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  navigate(path)
}
