import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatWhen } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Button, Empty, Field, Notice, Ok, Skeleton, Status } from '../ui.jsx'

const steps = ['announce.stepGroup', 'announce.stepPeople', 'announce.stepDetails', 'announce.stepSlot', 'announce.stepConfirm']

export function Announce({ user, zone }) {
  const { t } = useI18n()
  const [step, setStep] = useState(0)
  const [groups, setGroups] = useState(null)
  const [error, setError] = useState(null)
  const [groupId, setGroupId] = useState('')
  const [members, setMembers] = useState([])
  const [selected, setSelected] = useState([])
  const [duration, setDuration] = useState(4)
  const [meetingType, setMeetingType] = useState('in_person')
  const [location, setLocation] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [urgent, setUrgent] = useState(false)
  const [urgencyReason, setUrgencyReason] = useState('')
  const [quota, setQuota] = useState(null)
  const [slots, setSlots] = useState([])
  const [slot, setSlot] = useState(null)
  const [done, setDone] = useState(null)

  const group = (groups || []).find((item) => String(item.id) === String(groupId))
  const chief = group && user && group.chiefId === user.id

  useEffect(() => {
    let live = true
    api('/api/groups')
      .then((rows) => { if (live) setGroups(rows.filter((item) => item.status === 'validated')) })
      .catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!groupId) return undefined
    let live = true
    setQuota(null)
    api(`/api/groups/${groupId}`)
      .then((detail) => {
        if (!live) return
        setMembers(detail.members || [])
        setSelected((detail.members || []).map((member) => member.id))
        setDuration(detail.typicalDurationBlocks || 4)
      })
      .catch((caught) => { if (live) setError(caught) })
    if (chief) {
      api(`/api/groups/${groupId}/emergency`)
        .then((row) => { if (live) setQuota(row) })
        .catch(() => { if (live) setQuota(null) })
    }
    return () => { live = false }
  }, [groupId, chief])

  async function loadSlots(event) {
    event.preventDefault()
    setError(null)
    try {
      const body = {
        groupId: Number(groupId),
        participantIds: selected,
        durationBlocks: Number(duration),
        meetingType,
        urgent: Boolean(chief && urgent),
        title: title || ' ',
        location: location || ' ',
      }
      const data = await api('/api/meetings/free-slots', { method: 'POST', body })
      setSlots(data.freeSlots || [])
      setSlot(null)
      setStep(3)
    } catch (caught) {
      setError(caught)
      setSlots(caught.data?.freeSlots || [])
    }
  }

  async function confirm(event) {
    event.preventDefault()
    setError(null)
    try {
      const created = await api('/api/meetings', {
        method: 'POST',
        body: {
          groupId: Number(groupId),
          participantIds: selected,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          title,
          description,
          meetingType,
          location,
          urgent: Boolean(chief && urgent),
          urgencyReason,
        },
      })
      setDone(created.id)
    } catch (caught) {
      setError(caught)
      if (Array.isArray(caught.data?.freeSlots)) setSlots(caught.data.freeSlots)
    }
  }

  function toggle(id) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  if (done) {
    return (
      <section className="narrow rise">
        <Ok text={t('announce.done')} />
        <Button type="button" onClick={() => navigate(`/meetings/${done}`)}>{t('groups.open')}</Button>
      </section>
    )
  }

  return (
    <section className="narrow rise">
      <h1>{t('announce.title')}</h1>
      <p className="eyebrow">{t('announce.step', { current: step + 1, total: steps.length })}</p>
      <ol className="steps">
        {steps.map((key, index) => <li key={key} aria-current={index === step ? 'step' : undefined}>{t(key)}</li>)}
      </ol>
      <Notice error={error} zone={zone} />
      {step === 0 ? (
        <form onSubmit={(event) => { event.preventDefault(); setStep(1) }}>
          {groups === null ? <Skeleton lines={2} /> : null}
          {groups && groups.length === 0 ? <Empty text={t('announce.noGroup')} /> : null}
          <Field id="group" label={t('announce.group')}>
            <select id="group" value={groupId} onChange={(event) => setGroupId(event.target.value)} required>
              <option value="" />
              {(groups || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </Field>
          <Button type="submit">{t('announce.next')}</Button>
        </form>
      ) : null}
      {step === 1 ? (
        <form onSubmit={(event) => { event.preventDefault(); setStep(2) }}>
          <fieldset>
            <legend>{t('announce.participants')}</legend>
            {members.map((member) => (
              <label key={member.id} className="check">
                <input type="checkbox" checked={selected.includes(member.id)} onChange={() => toggle(member.id)} />
                <span>{member.fullName}</span>
                <span className="hint">{t(`role.${member.role}`)}</span>
              </label>
            ))}
          </fieldset>
          <div className="actions">
            <Button type="button" variant="ghost" onClick={() => setStep(0)}>{t('announce.back')}</Button>
            <Button type="submit">{t('announce.next')}</Button>
          </div>
        </form>
      ) : null}
      {step === 2 ? (
        <form onSubmit={loadSlots}>
          <Field id="duration" label={t('announce.duration')} hint={t('announce.blocks', { n: duration })}>
            <input id="duration" type="number" min="1" value={duration} onChange={(event) => setDuration(event.target.value)} required />
          </Field>
          <fieldset>
            <legend>{t('announce.type')}</legend>
            <label className="check"><input type="radio" name="type" checked={meetingType === 'in_person'} onChange={() => setMeetingType('in_person')} /> {t('announce.inPerson')}</label>
            <label className="check"><input type="radio" name="type" checked={meetingType === 'online'} onChange={() => setMeetingType('online')} /> {t('announce.online')}</label>
          </fieldset>
          <Field id="location" label={t('announce.location')}>
            <input id="location" value={location} onChange={(event) => setLocation(event.target.value)} required />
          </Field>
          <Field id="title" label={t('announce.name')}>
            <input id="title" value={title} onChange={(event) => setTitle(event.target.value)} required />
          </Field>
          <Field id="description" label={t('announce.description')}>
            <textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </Field>
          {chief ? (
            <>
              {quota ? <p>{t('announce.quota', { remaining: quota.remaining, quota: quota.quota })}</p> : null}
              <label className="check">
                <input type="checkbox" checked={urgent} onChange={(event) => setUrgent(event.target.checked)} />
                {t('announce.urgent')}
              </label>
              {urgent ? (
                <Field id="urgency" label={t('announce.reason')}>
                  <input id="urgency" value={urgencyReason} onChange={(event) => setUrgencyReason(event.target.value)} />
                </Field>
              ) : null}
            </>
          ) : null}
          <div className="actions">
            <Button type="button" variant="ghost" onClick={() => setStep(1)}>{t('announce.back')}</Button>
            <Button type="submit">{t('announce.next')}</Button>
          </div>
        </form>
      ) : null}
      {step === 3 ? (
        <div>
          <h2>{t('announce.slots')}</h2>
          {slots.length === 0 ? <p>{t('announce.noSlots')}</p> : (
            <ul className="cards">
              {slots.map((item) => (
                <li key={item.startsAt}>
                  <button type="button" className="slot-button" onClick={() => { setSlot(item); setStep(4) }}>
                    <Status kind="free" />
                    <span>{t('common.range', { start: formatWhen(item.startsAt, zone), end: formatWhen(item.endsAt, zone) })}</span>
                    <span>{t('announce.choose')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Button type="button" variant="ghost" onClick={() => setStep(2)}>{t('announce.back')}</Button>
        </div>
      ) : null}
      {step === 4 && slot ? (
        <form onSubmit={confirm}>
          <h2>{t('announce.stepConfirm')}</h2>
          <p><strong>{title}</strong></p>
          <p>{group ? group.name : ''}</p>
          <p>{t('common.range', { start: formatWhen(slot.startsAt, zone), end: formatWhen(slot.endsAt, zone) })}</p>
          <p>{kindText(meetingType)} — {location}</p>
          {error && Array.isArray(error.data?.freeSlots) ? (
            <>
              <h2>{t('announce.alternatives')}</h2>
              <ul className="cards">
                {error.data.freeSlots.map((item) => (
                  <li key={item.startsAt}>
                    <button type="button" className="slot-button" onClick={() => { setSlot(item); setError(null) }}>
                      <Status kind="free" />
                      <span>{t('common.range', { start: formatWhen(item.startsAt, zone), end: formatWhen(item.endsAt, zone) })}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <div className="actions">
            <Button type="button" variant="ghost" onClick={() => setStep(3)}>{t('announce.back')}</Button>
            <Button type="submit">{t('announce.confirm')}</Button>
          </div>
        </form>
      ) : null}
    </section>
  )
}

export function MeetingDetail({ id, user, zone }) {
  const { t } = useI18n()
  const [meeting, setMeeting] = useState(null)
  const [names, setNames] = useState(new Map())
  const [sheet, setSheet] = useState(null)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [studentId, setStudentId] = useState('')
  const [members, setMembers] = useState([])
  const [slots, setSlots] = useState([])
  const [slot, setSlot] = useState(null)
  const [marks, setMarks] = useState({})
  const [correction, setCorrection] = useState('')

  async function reload() {
    const detail = await api(`/api/meetings/${id}`)
    const students = await api('/api/class/students')
    const map = new Map(students.map((student) => [student.id, student.fullName]))
    setMeeting(detail)
    setNames(map)
    const group = await api(`/api/groups/${detail.groupId}`)
    setMembers(group.members || [])
    try {
      const attendance = await api(`/api/meetings/${id}/attendance`)
      setSheet(attendance)
      const next = {}
      for (const row of [...(attendance.present || []), ...(attendance.absent || [])]) next[row.studentId] = Boolean(row.present)
      setMarks(next)
    } catch (caught) {
      if (caught.code !== 'HORS_DELAI' && caught.code !== 'NOT_RECORDED') setError(caught)
    }
  }

  useEffect(() => {
    let live = true
    reload().catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [id])

  async function cancel(event) {
    event.preventDefault()
    setError(null)
    try {
      await api(`/api/meetings/${id}/cancel`, { method: 'POST', body: { reason } })
      setMessage(t('meeting.cancelled'))
      await reload()
    } catch (caught) {
      setError(caught)
    }
  }

  async function move(event) {
    event.preventDefault()
    setError(null)
    try {
      const created = await api(`/api/meetings/${id}/move`, {
        method: 'POST',
        body: {
          groupId: meeting.groupId,
          participantIds: meeting.participantIds,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          title: meeting.title,
          description: meeting.description,
          meetingType: meeting.meetingType,
          location: meeting.location,
          urgent: false,
          reason,
        },
      })
      navigate(`/meetings/${created.id}`)
    } catch (caught) {
      setError(caught)
    }
  }

  async function askSlots() {
    setError(null)
    try {
      const blocks = Math.max(1, Math.round((new Date(meeting.endsAt) - new Date(meeting.startsAt)) / 60000 / 15))
      const data = await api('/api/meetings/free-slots', {
        method: 'POST',
        body: {
          groupId: meeting.groupId,
          participantIds: meeting.participantIds,
          durationBlocks: blocks,
          exceptMeetingId: Number(id),
          meetingType: meeting.meetingType,
          title: meeting.title,
          location: meeting.location,
        },
      })
      setSlots(data.freeSlots || [])
    } catch (caught) {
      setError(caught)
    }
  }

  async function add(event) {
    event.preventDefault()
    setError(null)
    try {
      await api(`/api/meetings/${id}/participants`, { method: 'POST', body: { studentId: Number(studentId) } })
      setStudentId('')
      await reload()
    } catch (caught) {
      setError(caught)
    }
  }

  async function remove(memberId) {
    setError(null)
    try {
      await api(`/api/meetings/${id}/participants/${memberId}/remove`, { method: 'POST', body: { reason } })
      await reload()
    } catch (caught) {
      setError(caught)
    }
  }

  async function saveSheet(event) {
    event.preventDefault()
    setError(null)
    const ids = meeting.participantIds || []
    const entries = ids.map((student) => ({ studentId: student, present: Boolean(marks[student]) }))
    try {
      const saved = await api(`/api/meetings/${id}/attendance`, {
        method: 'PUT',
        body: { entries, reason: sheet && sheet.recorded ? correction : '' },
      })
      setSheet(saved)
      setMessage(t('meeting.saved'))
    } catch (caught) {
      setError(caught)
    }
  }

  if (!meeting && !error) return <Skeleton lines={5} />
  if (!meeting) return <Notice error={error} zone={zone} />
  const chief = members.some((member) => member.id === user.id && member.role === 'chief')
  const deputy = members.some((member) => member.id === user.id && member.role === 'deputy')
  const canEdit = meeting.status === 'announced' && (chief || deputy)

  return (
    <section className="rise">
      <p className="eyebrow">{meeting.groupName}</p>
      <h1>{meeting.title}</h1>
      <p>{kindText(meeting.status)}{meeting.urgent ? ` · ${t('meeting.urgent')}` : ''}</p>
      <p>{t('common.range', { start: formatWhen(meeting.startsAt, zone), end: formatWhen(meeting.endsAt, zone) })}</p>
      <p>{t('meeting.where')}: {meeting.location}</p>
      <p>{kindText(meeting.meetingType)}</p>
      {meeting.description ? <p>{meeting.description}</p> : null}
      <Notice error={error} zone={zone} />
      <Ok text={message} />
      <h2>{t('meeting.participants')}</h2>
      <ul className="plain">
        {(meeting.participantIds || []).map((memberId) => (
          <li key={memberId} className="row-line">
            <span>{names.get(memberId) || memberId}{memberId === user.id ? ` (${t('common.you')})` : ''}</span>
            {canEdit ? <Button type="button" variant="ghost" onClick={() => remove(memberId)}>{t('meeting.remove')}</Button> : null}
          </li>
        ))}
      </ul>
      {canEdit ? (
        <>
          <form onSubmit={add} className="inline">
            <Field id="add" label={t('meeting.add')}>
              <select id="add" value={studentId} onChange={(event) => setStudentId(event.target.value)} required>
                <option value="" />
                {members.filter((member) => !(meeting.participantIds || []).includes(member.id)).map((member) => (
                  <option key={member.id} value={member.id}>{member.fullName}</option>
                ))}
              </select>
            </Field>
            <Button type="submit">{t('meeting.add')}</Button>
          </form>
          <form onSubmit={cancel}>
            <Field id="cancel-reason" label={t('meeting.reason')}>
              <input id="cancel-reason" value={reason} onChange={(event) => setReason(event.target.value)} required />
            </Field>
            <Button type="submit" variant="danger">{t('meeting.cancel')}</Button>
          </form>
          <div className="stack">
            <h2>{t('meeting.move')}</h2>
            <Button type="button" variant="ghost" onClick={askSlots}>{t('meeting.pickSlot')}</Button>
            <ul className="cards">
              {slots.map((item) => (
                <li key={item.startsAt}>
                  <button type="button" className={slot && slot.startsAt === item.startsAt ? 'slot-button current' : 'slot-button'} onClick={() => setSlot(item)}>
                    <Status kind="free" />
                    <span>{t('common.range', { start: formatWhen(item.startsAt, zone), end: formatWhen(item.endsAt, zone) })}</span>
                  </button>
                </li>
              ))}
            </ul>
            {slot ? <Button type="button" onClick={move}>{t('meeting.move')}</Button> : null}
          </div>
        </>
      ) : null}
      <Attendance meeting={meeting} names={names} sheet={sheet} marks={marks} setMarks={setMarks} correction={correction} setCorrection={setCorrection} onSave={saveSheet} zone={zone} t={t} user={user} />
    </section>
  )
}

function Attendance({ meeting, names, sheet, marks, setMarks, correction, setCorrection, onSave, zone, t, user }) {
  return (
    <section>
      <h2>{t('meeting.attendance')}</h2>
      {sheet ? (
        <p>{t('meeting.deadlines', { entry: formatWhen(sheet.entryDeadline, zone), correction: formatWhen(sheet.correctionDeadline, zone) })}</p>
      ) : <p>{t('meeting.notYet')}</p>}
      {sheet && sheet.locked ? <p><Status kind="archived" /> {t('meeting.locked')}</p> : null}
      <form onSubmit={onSave}>
        <ul className="plain">
          {(meeting.participantIds || []).map((studentId) => (
            <li key={studentId}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={Boolean(marks[studentId])}
                  disabled={sheet && sheet.locked}
                  onChange={(event) => setMarks((current) => ({ ...current, [studentId]: event.target.checked }))}
                />
                <span>{names.get(studentId) || studentId}{studentId === user.id ? ` (${t('common.you')})` : ''}</span>
                <span>{marks[studentId] ? <Status kind="present" /> : <Status kind="absent" />}</span>
              </label>
            </li>
          ))}
        </ul>
        {sheet && sheet.recorded ? (
          <Field id="correction" label={t('meeting.correctionReason')}>
            <input id="correction" value={correction} onChange={(event) => setCorrection(event.target.value)} />
          </Field>
        ) : null}
        <Button type="submit" disabled={sheet && sheet.locked}>{sheet && sheet.recorded ? t('meeting.correct') : t('meeting.save')}</Button>
      </form>
      <p className="links">
        <a href={`/api/meetings/${meeting.id}/attendance.txt`}>{t('meeting.exportText')}</a>
        <a href={`/api/meetings/${meeting.id}/attendance.pdf`}>{t('meeting.exportPdf')}</a>
      </p>
    </section>
  )
}
