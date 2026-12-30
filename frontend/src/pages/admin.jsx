import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { blockClock, formatWhen, weekdayName } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { Button, Field, Notice, Ok, Skeleton, Status } from '../ui.jsx'

export function Admin({ zone, section = 'console' }) {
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

  if (section === 'places') return <AdminPlaces t={t} />
  if (section === 'import') return <AdminImport t={t} />
  if (section === 'question') return <AdminEditor t={t} />
  if (section === 'settings') {
    return (
      <section className="rise admin-settings">
        <Notice error={error} zone={zone} />
        <Ok text={message} />
        <AdminSettingsList t={t} params={params} />
      </section>
    )
  }

  return (
    <section className="rise admin-console" data-tour="admin">
      <Notice error={error} zone={zone} />
      <Ok text={message} />
      <div className="admin-bento">
        <article className="card place-card">
          <h2>{t('admin.placesWeek')}</h2>
          <div className="ring big" style={{ '--p': 78 }}><span>78%<small>{t('admin.charge')}</small></span></div>
          <p className="warn-line">{t('admin.thresholdHit')}</p>
        </article>
        <article className="card">
          <span className="chip">{t('admin.voteChip')}</span>
          <h2>{t('home.voteSample')}</h2>
          <div className="meter"><span style={{ width: '72%' }} /></div>
          <div className="meter ink"><span style={{ width: '40%' }} /></div>
          <a className="button dark" href="/votes">{t('admin.closeVote')}</a>
        </article>
        <article className="jhero">
          <p>{t('admin.rule72')}</p>
          <strong className="jnum">{t('admin.twoSheets')}</strong>
          <p>{t('admin.sheetsHint')}</p>
          <p>{t('admin.inviteShown')}</p>
        </article>
        <article className="card history-card">
          <div className="bar"><h2>{t('admin.historyTitle')}</h2><span className="chip ok">{t('admin.verified')}</span></div>
          {[
            ['admin.hist1Kind', 'admin.hist1', 'admin.hist1Meta', 'admin.hist1Hash'],
            ['admin.hist2Kind', 'admin.hist2', 'admin.hist2Meta', 'admin.hist2Hash'],
            ['admin.hist3Kind', 'admin.hist3', 'admin.hist3Meta', 'admin.hist3Hash'],
            ['admin.hist4Kind', 'admin.hist4', 'admin.hist4Meta', 'admin.hist4Hash'],
          ].map(([kind, title, meta, hash]) => (
            <div key={title} className="history-row">
              <div className="bar"><span className="chip">{t(kind)}</span><span className="quiet">{t(hash)}</span></div>
              <strong>{t(title)}</strong>
              <p className="quiet">{t(meta)}</p>
            </div>
          ))}
        </article>
        <article className="card import-card">
          <h2>{t('admin.quickImport')}</h2>
          <p>{t('admin.quickImportLead')}</p>
          <a className="button ghost" href="/admin/import">{t('admin.dropFile')}</a>
          <a className="button" href="/revise/import">{t('admin.openMatch')}</a>
        </article>
        <article className="card team-card">
          <img src="/photos/admin-team.webp" alt={t('photo.admin')} width="640" height="360" loading="lazy" />
          <strong>{t('admin.teamTitle')}</strong>
          <p className="quiet">{t('admin.teamLead')}</p>
        </article>
      </div>
    </section>
  )
}

function AdminPlaces({ t }) {
  const rows = [
    [t('admin.rowCourses'), '18 h', 70],
    [t('admin.rowRevise'), '11 h', 45],
    [t('admin.rowProjects'), '6 h', 28],
    [t('admin.rowPrivate'), '6 h', 28],
  ]
  return (
    <section className="rise">
      <article className="card place-card">
        <div className="ring big" style={{ '--p': 78 }}><span>78%</span></div>
        <p>{t('admin.almostFull')}</p>
      </article>
      {rows.map(([label, hours, pct]) => (
        <article key={label} className="card subject-row">
          <div className="bar"><strong>{label}</strong><span>{hours}</span></div>
          <div className="meter"><span style={{ width: `${pct}%` }} /></div>
        </article>
      ))}
    </section>
  )
}

function AdminImport({ t }) {
  return (
    <section className="rise">
      <article className="card import-drop">
        <strong>{t('admin.importFile')}</strong>
        <p className="quiet">{t('admin.importMeta')}</p>
      </article>
      {[
        [t('admin.colA'), t('admin.mapSubject'), 'ok'],
        [t('admin.colB'), t('admin.mapQuestion'), 'ok'],
        [t('admin.colC'), t('admin.mapAnswer'), 'ok'],
        [t('admin.colD'), t('admin.mapEmpty'), 'bad'],
      ].map(([col, map, tone]) => (
        <article key={col} className={`card map-row ${tone}`}>
          <span>{col}</span>
          <span className="chip">{map}</span>
        </article>
      ))}
      <p className="notice">{t('admin.importWarn')}</p>
      <a className="button block" href="/revise/import">{t('admin.importCta')}</a>
    </section>
  )
}

function AdminSettingsList({ t, params }) {
  const rows = [
    [t('admin.lockTitle'), t('admin.lockLead'), '72 h'],
    [t('admin.voteThreshold'), t('admin.voteMajority'), '50%'],
    [t('admin.baremeTitle'), t('admin.baremeLead'), '+0,5 / -1'],
    [t('admin.inviteCode'), t('admin.inviteRenew'), params?.inviteCode || '4GI-27'],
    [t('admin.archiveHistory'), t('admin.proofOk'), t('admin.export')],
  ]
  return (
    <div className="settings-list">
      {rows.map(([title, lead, chip]) => (
        <article key={title} className="card settings-row">
          <div><strong>{title}</strong><p className="quiet">{lead}</p></div>
          <span className="chip">{chip}</span>
        </article>
      ))}
      <button type="button" className="button block">{t('admin.saveShort')}</button>
    </div>
  )
}

function AdminEditor({ t }) {
  const types = [t('exercise.calc.title'), t('revise.qcmTitle'), t('admin.guided'), t('exercise.paper.title')]
  return (
    <section className="rise">
      <p><strong>{t('admin.exerciseType')}</strong></p>
      <div className="theme-row">
        {types.map((label, i) => <button key={label} type="button" className="seg" aria-pressed={i === 0}>{label}</button>)}
      </div>
      <label>{t('admin.statement')}</label>
      <textarea defaultValue={t('admin.statementSample')} />
      <label>{t('admin.correction')}</label>
      <textarea defaultValue={t('admin.correctionSample')} />
      <article className="card">
        <strong>{t('admin.gridTitle')}</strong>
        <p>{t('admin.gridBody')}</p>
      </article>
      <button type="button" className="button block">{t('admin.saveQuestion')}</button>
      <button type="button" className="button ghost block">{t('common.cancel')}</button>
    </section>
  )
}
