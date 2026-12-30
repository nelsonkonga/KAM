import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { blockClock, formatWhen, weekdayName } from '../format.js'
import { kindText, useI18n } from '../i18n.js'
import { AlertTriangle, ArrowRight, Check, CircleHelp, X } from 'lucide-react'
import { MathText } from '../screens/Math.jsx'
import { Button, Field, Notice, Ok, Skeleton, Status, go } from '../ui.jsx'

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
      <header className="desk-head desktop-only">
        <div>
          <h1>{t('admin.consoleTitle')}</h1>
          <p className="quiet">{t('admin.consoleSub')}</p>
        </div>
        <div className="desk-actions">
          <span className="quiet help-chip"><CircleHelp size={14} /> {t('admin.help')}</span>
          <a className="button" href="/announce" onClick={go('/announce')}>{t('admin.publishAlert')}</a>
        </div>
      </header>
      <div className="admin-bento">
        <article className="card place-card">
          <h2>{t('admin.placesWeek')}</h2>
          <div className="ring big" style={{ '--p': 78 }}><span>78%<small>{t('admin.charge')}</small></span></div>
          <p className="warn-line"><AlertTriangle size={14} /> {t('admin.thresholdHit')}</p>
        </article>
        <article className="card">
          <span className="chip">{t('admin.voteChip')}</span>
          <h2>{t('home.voteSample')}</h2>
          <div className="meter"><span style={{ width: '72%' }} /></div>
          <div className="meter ink"><span style={{ width: '40%' }} /></div>
          <a className="button dark" href="/votes">{t('admin.closeVote')}<ArrowRight size={14} /></a>
        </article>
        <article className="jhero">
          <p>{t('admin.rule72')}</p>
          <strong className="jnum">{t('admin.twoSheets')}</strong>
          <p>{t('admin.sheetsHint')}</p>
          <p className="invite-pill">{t('admin.inviteShown')}</p>
        </article>
        <article className="card history-card">
          <div className="bar"><h2>{t('admin.historyTitle')}</h2><span className="chip ok"><Check size={12} /> {t('admin.verified')}</span></div>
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
          <a className="button ghost drop-zone" href="/admin/import">{t('admin.dropFile')}</a>
          <a className="button" href="/revise/import">{t('admin.openMatch')}</a>
        </article>
        <article className="card team-card">
          <img src="/photos/afrique/developpeurs_01.webp" alt={t('photo.admin')} width="640" height="360" loading="lazy" />
          <strong>{t('admin.teamTitle')}</strong>
          <p className="quiet">{t('admin.teamLead')}</p>
        </article>
      </div>
    </section>
  )
}

function AdminPlaces({ t }) {
  const rows = [
    [t('admin.rowCourses'), '18 h', 35, 'ink'],
    [t('admin.rowRevise'), '11 h', 20, ''],
    [t('admin.rowProjects'), '6 h', 12, 'grey'],
    [t('admin.rowPrivate'), '6 h', 12, 'grey'],
  ]
  return (
    <section className="rise places-board">
      <article className="card place-card">
        <div className="ring big" style={{ '--p': 78 }}><span>78%</span></div>
        <p>{t('admin.almostFull')}</p>
      </article>
      {rows.map(([label, hours, pct, tone]) => (
        <article key={label} className="card subject-row">
          <div className="bar"><strong>{label}</strong><span className={tone === '' ? 'accent' : ''}>{hours}</span></div>
          <div className={`meter${tone ? ` ${tone}` : ''}`}><span style={{ width: `${pct}%` }} /></div>
        </article>
      ))}
    </section>
  )
}

function AdminImport({ t }) {
  return (
    <section className="rise admin-import">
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
          <span className={`chip ${tone === 'ok' ? 'ok' : 'bad-soft'}`}>{tone === 'ok' ? <ArrowRight size={12} /> : <X size={12} />}{map.replace(/^→\s*/, '')}</span>
        </article>
      ))}
      <p className="bad-row"><X size={14} /> {t('admin.importWarn')}</p>
      <a className="button block" href="/revise/import">{t('admin.importCta')}<ArrowRight size={16} /></a>
    </section>
  )
}

function AdminSettingsList({ t, params }) {
  const rows = [
    [t('admin.lockTitle'), t('admin.lockLead'), '72 h'],
    [t('admin.voteThreshold'), t('admin.voteMajority'), '50%'],
    [t('admin.baremeTitle'), t('admin.baremeLead'), '+0,5 / -1'],
    [t('admin.inviteCode'), t('admin.inviteRenew'), params?.inviteCode || '4GI-27'],
    [t('admin.timezone'), t('admin.timezone'), params?.timezone || 'Africa/Douala'],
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
  const mobileTypes = [t('admin.typeCalc'), t('admin.typeQcm'), t('admin.guided'), t('admin.typePaperShort')]
  const deskTypes = [t('admin.typeQcm'), t('admin.typeShort'), t('admin.typeCalc'), t('admin.typeTable'), t('admin.typeTf'), t('admin.typeOrder'), t('admin.typePaper'), t('admin.typeMatch')]
  return (
    <section className="rise editor-board">
      <header className="desk-head desktop-only">
        <div>
          <h1>{t('admin.editorTitle')}</h1>
          <p className="quiet">{t('admin.editorDeskSub')}</p>
        </div>
      </header>
      <p className="mobile-only"><strong>{t('admin.exerciseType')}</strong></p>
      <p className="desktop-only"><strong>{t('admin.pickType')}</strong></p>
      <div className="editor-types mobile-only">
        {mobileTypes.map((label, i) => <button key={label} type="button" className="seg" aria-pressed={i === 0}>{label}</button>)}
      </div>
      <div className="editor-types desktop-only">
        {deskTypes.map((label) => <button key={label} type="button" className="seg" aria-pressed={label === t('admin.typeCalc')}>{label}</button>)}
      </div>
      <div className="editor-split">
        <div>
          <label className="mobile-only">{t('admin.statement')}</label>
          <label className="desktop-only">{t('admin.statementDesk')}</label>
          <p className="note mobile-only statement-preview"><MathText text={t('admin.statementFormula')} /></p>
          <p className="note desktop-only statement-preview statement-desk"><MathText text={t('admin.statementLeadDesk')} /><br /><MathText text={t('admin.statementVarsDesk')} /><br /><span className="formula-line"><MathText text={t('admin.statementCalcDesk')} /></span></p>
        </div>
        <div className="desktop-only">
          <label>{t('admin.modelDesk')}</label>
          <textarea defaultValue={t('admin.correctionDesk')} />
        </div>
      </div>
      <label className="mobile-only">{t('admin.correction')}</label>
      <textarea className="mobile-only" defaultValue={t('admin.correctionSample')} />
      <p className="desktop-only"><strong>{t('admin.gridDesk')}</strong></p>
      <article className="card mobile-only">
        <strong>{t('admin.gridTitle')}</strong>
        <p><Check size={14} /> <MathText text={t('admin.gridLine1')} /></p>
        <p>{t('admin.gridLine2')}</p>
        <p>{t('admin.gridLine3')}</p>
      </article>
      <div className="desktop-only">
        {[t('admin.g1'), t('admin.g2'), t('admin.g3')].map((line) => (
          <p key={line} className="grade-row"><span><Check size={14} /> <MathText text={line} /></span><span className="chip ok">{t('admin.plus1')}</span></p>
        ))}
        <p className="quiet">{t('admin.gridTotal')}</p>
      </div>
      <div className="editor-actions desktop-only">
        <button type="button" className="button ghost">{t('common.cancel')}</button>
        <button type="button" className="button ghost">{t('admin.preview')}</button>
        <button type="button" className="button">{t('admin.saveQuestion')}</button>
      </div>
      <button type="button" className="button block mobile-only">{t('admin.saveQuestion')}</button>
      <button type="button" className="button ghost block mobile-only">{t('common.cancel')}</button>
    </section>
  )
}
