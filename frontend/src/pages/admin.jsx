import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { blockClock, formatWhen, weekdayName } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { Button, Field, Notice, Ok, Skeleton, Status } from '../ui.jsx'

function FrenchWhen({ value, onChange, t }) {
  const [day, month, year, hour] = splitWhen(value)
  const set = (next) => onChange(joinWhen(next))
  return (
    <div className="french-when">
      <label>{t('admin.departDay')}<input inputMode="numeric" maxLength={2} value={day} onChange={(event) => set({ day: event.target.value, month, year, hour })} placeholder="jj" /></label>
      <label>{t('admin.departMonth')}<input inputMode="numeric" maxLength={2} value={month} onChange={(event) => set({ day, month: event.target.value, year, hour })} placeholder="mm" /></label>
      <label>{t('admin.departYear')}<input inputMode="numeric" maxLength={4} value={year} onChange={(event) => set({ day, month, year: event.target.value, hour })} placeholder="aaaa" /></label>
      <label>{t('admin.departHour')}<input value={hour} onChange={(event) => set({ day, month, year, hour: event.target.value })} placeholder="hh:mm" /></label>
    </div>
  )
}

function splitWhen(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/)
  if (!match) return ['', '', '', '']
  return [match[3], match[2], match[1], match[4]]
}

function joinWhen({ day, month, year, hour }) {
  if (!day || !month || year.length !== 4) return ''
  const clock = /^\d{2}:\d{2}$/.test(hour) ? hour : '00:00'
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${clock}`
}

export function Admin({ zone }) {
  const { t } = useI18n()
  const [params, setParams] = useState(null)
  const [blocks, setBlocks] = useState([])
  const [admins, setAdmins] = useState([])
  const [students, setStudents] = useState([])
  const [groups, setGroups] = useState([])
  const [viability, setViability] = useState(null)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [block, setBlock] = useState({ dayOfWeek: 1, start: '09:00', end: '10:00', label: '' })
  const [studentId, setStudentId] = useState('')
  const [confirmArchive, setConfirmArchive] = useState(false)
  const [departAt, setDepartAt] = useState('')
  const [fileName, setFileName] = useState('')

  async function reload() {
    const [parameters, timetable, adminRows, people, groupRows, board] = await Promise.all([
      api('/api/class/parameters'),
      api('/api/class/timetable'),
      api('/api/admins'),
      api('/api/class/students'),
      api('/api/groups'),
      api('/api/class/viability'),
    ])
    setParams(parameters)
    setBlocks(timetable)
    setAdmins(adminRows)
    setStudents(people)
    setGroups(groupRows.filter((group) => group.status === 'proposed'))
    setViability(board)
  }

  useEffect(() => {
    let live = true
    reload().catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [])

  function update(key, value) {
    setParams((current) => ({ ...current, [key]: value }))
  }

  async function saveParams(event) {
    event.preventDefault()
    setError(null)
    try {
      setParams(await api('/api/class/parameters', {
        method: 'PATCH',
        body: {
          announcementDelayBlocks: Number(params.announcementDelayBlocks),
          finalReminderMinutes: Number(params.finalReminderMinutes),
          emergencyWeeklyQuota: Number(params.emergencyWeeklyQuota),
          saturationAlertThreshold: Number(params.saturationAlertThreshold),
          accessRetentionMonths: Number(params.accessRetentionMonths),
          timezone: params.timezone,
        },
      }))
      setMessage(t('admin.saved'))
    } catch (caught) {
      setError(caught)
    }
  }

  async function addBlock(event) {
    event.preventDefault()
    setError(null)
    try {
      await api('/api/class/timetable/blocks', {
        method: 'POST',
        body: { ...block, dayOfWeek: Number(block.dayOfWeek) },
      })
      setBlocks(await api('/api/class/timetable'))
    } catch (caught) {
      setError(caught)
    }
  }

  async function importFile(event) {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    setError(null)
    const body = new FormData()
    body.append('file', file)
    try {
      setBlocks(await api('/api/class/timetable/import', { method: 'POST', body }))
    } catch (caught) {
      setError(caught)
    }
  }

  async function removeBlock(id) {
    setError(null)
    try {
      await api(`/api/class/timetable/blocks/${id}`, { method: 'DELETE' })
      setBlocks(await api('/api/class/timetable'))
    } catch (caught) {
      setError(caught)
    }
  }

  async function grant(event) {
    event.preventDefault()
    setError(null)
    try {
      await api('/api/admins', { method: 'POST', body: { studentId: Number(studentId) } })
      setAdmins(await api('/api/admins'))
    } catch (caught) {
      setError(caught)
    }
  }

  async function run(path, body) {
    setError(null)
    try {
      await api(path, { method: 'POST', body: body || {} })
      setMessage(t('settings.saved'))
      await reload()
    } catch (caught) {
      setError(caught)
    }
  }

  if (!params && !error) return <Skeleton lines={6} />

  let parsed = null
  if (viability && viability.available && viability.result) {
    try { parsed = JSON.parse(viability.result) } catch { parsed = null }
  }

  return (
    <section className="rise admin-page">
      <h1 className="admin-title">{t('admin.title')}</h1>
      <Notice error={error} zone={zone} />
      <Ok text={message} />
      {params ? (
        <form onSubmit={saveParams} className="narrow card">
          <h2>{t('admin.parameters')}</h2>
          <Field id="delay" label={t('admin.delay')}>
            <input id="delay" type="number" value={params.announcementDelayBlocks} onChange={(event) => update('announcementDelayBlocks', event.target.value)} />
          </Field>
          <Field id="reminder" label={t('admin.reminder')}>
            <input id="reminder" type="number" value={params.finalReminderMinutes} onChange={(event) => update('finalReminderMinutes', event.target.value)} />
          </Field>
          <Field id="quota" label={t('admin.quota')}>
            <input id="quota" type="number" value={params.emergencyWeeklyQuota} onChange={(event) => update('emergencyWeeklyQuota', event.target.value)} />
          </Field>
          <Field id="threshold" label={t('admin.threshold')}>
            <input id="threshold" type="number" step="0.01" value={params.saturationAlertThreshold} onChange={(event) => update('saturationAlertThreshold', event.target.value)} />
          </Field>
          <Field id="retention" label={t('admin.retention')}>
            <input id="retention" type="number" value={params.accessRetentionMonths} onChange={(event) => update('accessRetentionMonths', event.target.value)} />
          </Field>
          <Field id="zone" label={t('admin.timezone')}>
            <input id="zone" value={params.timezone} onChange={(event) => update('timezone', event.target.value)} />
          </Field>
          <Button type="submit">{t('admin.save')}</Button>
        </form>
      ) : null}

      {params?.inviteCode ? (
        <article className="panel">
          <h2>{t('admin.invite')}</h2>
          <p>{t('admin.inviteHelp')}</p>
          <p><code>{params.inviteCode}</code></p>
          <p><a href={`/join/${params.inviteCode}`}>{t('admin.inviteLink')}</a></p>
          <Button type="button" variant="ghost" onClick={async () => {
            setError(null)
            try {
              const row = await api('/api/class/invite', { method: 'POST', body: {} })
              setParams((current) => ({ ...current, inviteCode: row.inviteCode }))
              setMessage(t('admin.inviteRotated'))
            } catch (caught) {
              setError(caught)
            }
          }}>{t('admin.inviteRotate')}</Button>
        </article>
      ) : null}

      <section className="card admin-block">
      <h2>{t('admin.timetable')}</h2>
      <p className="hint">{t('admin.importHint')}</p>
      <Field id="file" label={t('admin.import')}>
        <label className="button file-button" htmlFor="file">{fileName || t('admin.chooseFile')}</label>
        <input id="file" className="sr-only" type="file" accept=".csv,.xlsx,text/csv" onChange={(event) => { setFileName(event.target.files?.[0]?.name || ''); importFile(event) }} />
      </Field>
      <ul className="plain">
        {blocks.map((item) => (
          <li key={item.id} className="row-line">
            <span className="status status-course">{t('agenda.course')}</span>
            <span>{weekdayName(item.dayOfWeek)}</span>
            <span>{blockClock(item.startBlock)} à {blockClock(item.endBlock)}</span>
            <strong>{item.label}</strong>
            <Button type="button" variant="ghost" onClick={() => removeBlock(item.id)}>{t('admin.removeBlock')}</Button>
          </li>
        ))}
      </ul>
      <form onSubmit={addBlock} className="inline">
        <Field id="day" label={t('admin.blockDay')}>
          <select id="day" value={block.dayOfWeek} onChange={(event) => setBlock({ ...block, dayOfWeek: event.target.value })}>
            {[1, 2, 3, 4, 5, 6, 7].map((day) => <option key={day} value={day}>{weekdayName(day)}</option>)}
          </select>
        </Field>
        <Field id="start" label={t('admin.blockStart')}>
          <input id="start" value={block.start} onChange={(event) => setBlock({ ...block, start: event.target.value })} required />
        </Field>
        <Field id="end" label={t('admin.blockEnd')}>
          <input id="end" value={block.end} onChange={(event) => setBlock({ ...block, end: event.target.value })} required />
        </Field>
        <Field id="label" label={t('admin.blockLabel')}>
          <input id="label" value={block.label} onChange={(event) => setBlock({ ...block, label: event.target.value })} required />
        </Field>
        <Button type="submit">{t('admin.addBlock')}</Button>
      </form>
      </section>

      <section className="card admin-block">
      <h2>{t('admin.groups')}</h2>
      <ul className="plain">
        {groups.map((group) => (
          <li key={group.id} className="row-line">
            <span>{group.name}</span>
            <span>{kindText(group.status)}</span>
            <Button type="button" onClick={() => run(`/api/groups/${group.id}/validate`)}>{t('groups.validate')}</Button>
            <Button type="button" variant="danger" onClick={() => run(`/api/groups/${group.id}/refuse`)}>{t('groups.refuse')}</Button>
          </li>
        ))}
      </ul>
      </section>

      <section className="card admin-block">
      <h2>{t('admin.admins')}</h2>
      <ul className="plain">
        {admins.map((admin) => (
          <li key={admin.studentId} className="row-line">
            <span>{admin.fullName}</span>
            <Button type="button" variant="ghost" onClick={() => run(`/api/admins/${admin.studentId}/revoke`)}>{t('admin.revoke')}</Button>
            <Button type="button" variant="ghost" onClick={() => run('/api/class/ownership/transfer', { studentId: admin.studentId })}>{t('admin.transfer')}</Button>
          </li>
        ))}
      </ul>
      <form onSubmit={grant} className="inline">
        <Field id="grant" label={t('admin.grant')}>
          <select id="grant" value={studentId} onChange={(event) => setStudentId(event.target.value)} required>
            <option value="" />
            {students.filter((student) => student.active).map((student) => (
              <option key={student.id} value={student.id}>{student.fullName}</option>
            ))}
          </select>
        </Field>
        <Button type="submit">{t('admin.grant')}</Button>
      </form>
      </section>

      <section className="card admin-block">
      <h2>{t('admin.students')}</h2>
      <ul className="plain">
        {students.map((student) => (
          <li key={student.id} className="row-line">
            <span>{student.fullName}</span>
            <span>{student.matricule}</span>
            <span>{student.phone}</span>
            <span>{student.active ? kindText('active') : kindText('archived')}</span>
            <Button type="button" variant="ghost" onClick={() => run(`/api/students/${student.id}/depart`, { effectiveAt: departAt ? new Date(departAt).toISOString() : null })}>{t('admin.depart')}</Button>
          </li>
        ))}
      </ul>
      <Field id="depart" label={t('admin.depart')}>
        <FrenchWhen value={departAt} onChange={setDepartAt} t={t} />
      </Field>
      </section>

      <section className="card admin-block">
      <h2>{t('admin.viability')}</h2>
      {!viability || viability.available === false ? (
        <p><Status kind="absent" /> {t('error.CALCULATION_UNAVAILABLE')}</p>
      ) : (
        <div>
          <p>{viability.exact ? t('admin.exact') : t('admin.inexact')}</p>
          <p>{t('admin.computed', { when: formatWhen(viability.computedAt, zone) })}</p>
          {parsed && parsed.maxMeetings !== undefined ? <p>{t('admin.max', { n: parsed.maxMeetings })}</p> : null}
        </div>
      )}
      </section>

      <section className="card admin-block">
      <h2>{t('admin.archive')}</h2>
      <p>{t('admin.archiveHelp')}</p>
      {confirmArchive ? (
        <Button type="button" variant="danger" onClick={() => run('/api/class/archive')}>{t('admin.archiveConfirm')}</Button>
      ) : (
        <Button type="button" variant="danger" onClick={() => setConfirmArchive(true)}>{t('admin.archive')}</Button>
      )}
      </section>
    </section>
  )
}
