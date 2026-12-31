import { AlertTriangle, ArrowLeft, ArrowRight, Check, CircleHelp, Clock, Flag, Square, SquareCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useI18n } from '../i18n.js'
import { installState, promptInstall, watchInstall } from '../install.js'
import { Mascot } from '../mascot.jsx'
import { navigate } from '../nav.js'
import { Register } from '../pages/auth.jsx'
import { resolvedTheme } from '../theme.js'
import { markTourDone } from '../tour.jsx'
import { BrandMark, go } from '../ui.jsx'
import { MathText } from './Math.jsx'

function Head({ title, sub, right }) {
  return (
    <header className="desk-head desktop-only">
      <div>
        <h1>{title}</h1>
        {sub ? <p className="quiet">{sub}</p> : null}
      </div>
      <div className="desk-actions">{right}</div>
    </header>
  )
}

export function BoardWizard() {
  const { t } = useI18n()
  const steps = ['l.sujet', 'l.groupe', 'l.creneau', 'l.lieu', 'l.valider']
  return (
    <section className="board wizard-board">
      <Head title={t('l.planTitle')} sub={t('l.planSub')} right={<><span className="help-chip"><CircleHelp size={14} /> {t('b.help')}</span><button type="button" className="button ghost">{t('l.cancelEsc')}</button></>} />
      <div className="stepper mobile-only">
        {steps.map((key, i) => (
          <span key={key} className={i === 1 ? 'now' : i === 0 ? 'done' : ''}>{i === 0 ? <i className="step-done"><Check size={12} /></i> : t(`l.n${i + 1}`)}<small>{t(key)}</small></span>
        ))}
      </div>
      <div className="wizard-steps desktop-only">
        <span className="chip ok"><Check size={14} /> {t('l.stepSujet')}</span>
        <span className="chip warm">{t('l.stepGroupe')}</span>
        <span className="chip">{t('l.step3')}</span>
        <span className="chip">{t('l.step4')}</span>
        <span className="chip">{t('l.step5')}</span>
      </div>
      <div className="bento2">
        <article className="card">
          <h2 className="mobile-only">{t('l.who')}</h2>
          <h2 className="desktop-only">{t('l.pickGroup')}</h2>
          <button type="button" className="choice-card picked"><i className="radio on"><Check size={14} /></i> <span><strong>{t('l.allPromo')}</strong><small>{t('l.allLead')}</small></span></button>
          <button type="button" className="choice-card"><i className="radio" /> <span><strong>{t('l.proj')}</strong><small>{t('l.projLead')}</small></span></button>
          <button type="button" className="choice-card"><i className="radio" /> <span><strong>{t('l.subg')}</strong><small>{t('l.subgLead')}</small></span></button>
          <div className="actions desktop-only">
            <button type="button" className="button ghost"><ArrowLeft size={16} /> {t('l.backSujet')}</button>
            <a className="button" href="/announce/slots" onClick={go('/announce/slots')}>{t('l.toSlot')}</a>
          </div>
        </article>
        <article className="card desktop-only">
          <img className="meet-photo" src="/photos/afrique/reunions_01.webp" alt="" />
          <h2>{t('l.recap')}</h2>
          <div className="ok-row"><strong>{t('l.step5ok')}</strong><p>{t('l.step5body')}</p></div>
        </article>
      </div>
      <div className="actions wizard-actions mobile-only">
        <button type="button" className="button ghost">{t('l.cancel')}</button>
        <a className="button" href="/announce/slots" onClick={go('/announce/slots')}>{t('l.toSlot')}</a>
      </div>
    </section>
  )
}

export function BoardSlots() {
  const { t } = useI18n()
  const slots = [
    ['08:00-09:30', 'l.free', ''],
    ['10:00-11:30', 'l.free', ''],
    ['13:00-14:30', 'l.selected', 'picked'],
    ['15:00-16:30', 'l.overlap2', 'warm'],
    ['17:00-18:30', 'l.free', ''],
    ['19:00-20:00', 'l.online', ''],
  ]
  return (
    <section className="board slots-board">
      <Head title={t('l.slotDesk')} sub={t('l.slotDeskSub')} right={<a className="button" href="/announce/overlap" onClick={go('/announce/overlap')}>{t('l.confirm13')}<ArrowRight size={16} /></a>} />
      <div className="slot-grid">
        {slots.map(([time, state, tone]) => (
          <article key={time} className={`card slot ${tone}`}><strong>{time}</strong><span>{t(state)}</span></article>
        ))}
      </div>
      <a className="button block mobile-only" href="/announce/overlap" onClick={go('/announce/overlap')}>{t('l.confirmSlot')}<ArrowRight size={16} /></a>
    </section>
  )
}

export function BoardOverlap() {
  const { t } = useI18n()
  return (
    <section className="board overlap-board">
      <Head title={t('l.ovDesk')} sub={t('l.ovDeskSub')} />
      <article className="card hot">
        <span className="chip hot-chip mobile-only"><AlertTriangle size={14} /> {t('l.overlap')}</span>
        <span className="chip hot-chip desktop-only"><AlertTriangle size={14} /> {t('l.overlapDesk')}</span>
        <h2 className="mobile-only">{t('l.mlTd')}</h2>
        <h2 className="desktop-only">{t('l.ovDeskTitle')}</h2>
        <p className="mobile-only ov-body">{t('l.ovBody')}</p>
        <div className="actions overlap-actions">
          <button type="button" className="button ghost mobile-only">{t('l.changeTime')}</button>
          <button type="button" className="button ghost desktop-only"><ArrowLeft size={16} /> {t('l.otherSlot')}</button>
          <button type="button" className="button">{t('l.acceptOv')}</button>
        </div>
      </article>
      <article className="card">
        <strong className="mobile-only">{t('l.justify')}</strong>
        <strong className="desktop-only">{t('l.justifyDesk')}</strong>
        <textarea className="bad-field" />
        <p className="bad-row mobile-only"><X size={14} /> {t('l.required')}</p>
        <p className="bad-row desktop-only"><X size={14} /> {t('l.requiredDesk')}</p>
      </article>
    </section>
  )
}

export function BoardOffline() {
  const { t } = useI18n()
  const [cached, setCached] = useState(null)
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    import('../revise/store/sync.js').then(({ activePack }) => activePack().then(setCached).catch(() => setCached(null)))
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])
  const count = cached?.pack?.items?.length || 0
  return (
    <section className="board offline-board">
      <div className="off-banner mobile-only"><BrandMark size={28} /><span>{online ? t('b.synced') : t('l.offBanner')}</span><button type="button" className="button" onClick={() => window.location.reload()}>{t('l.retry')}</button></div>
      <Head title={t('l.offDesk')} sub={t('l.offDeskSub')} right={<button type="button" className="button" onClick={() => window.location.reload()}>{t('l.retrySave')}</button>} />
      <p className="off-banner desktop-only"><AlertTriangle size={16} /><span>{online ? t('b.synced') : t('l.offWide')}</span></p>
      <h1 className="mobile-only">{online ? t('l.localMode') : t('l.offTitle')}</h1>
      <div className="bento2">
        <article className="card">
          <img className="meet-photo offline-photo" src="/photos/afrique/bibliotheque_01.webp" alt="" />
          <h2>{online ? t('l.localMode') : t('l.noNet')}</h2>
          <p>{cached ? t('offline.cached', { title: cached.title || cached.pack?.titre || '', n: String(count) }) : t('offline.none')}</p>
          <button type="button" className="button" onClick={() => navigate('/revise')}>{t('l.openLocal')}<ArrowRight size={16} /></button>
          <button type="button" className="button ghost" onClick={() => window.location.reload()}>{t('l.checkNet')}</button>
        </article>
        <article className="card off-cache">
          <h2>{t('l.cache')}</h2>
          <article><strong>{cached?.title || t('offline.none')}</strong><p className={cached ? 'ok' : 'quiet'}>{cached ? t('offline.cached', { title: cached.title || '', n: String(count) }) : t('offline.none')}</p></article>
        </article>
      </div>
    </section>
  )
}

export function BoardInstall() {
  const { t } = useI18n()
  const [state, setState] = useState(() => installState())
  const [note, setNote] = useState('')
  useEffect(() => watchInstall(() => setState(installState())), [])
  async function install() {
    const result = await promptInstall()
    setState(installState())
    if (result === 'unavailable') setNote(t('install.manual'))
    if (result === 'installed') setNote(t('install.done'))
  }
  function later() {
    navigate('/')
  }
  return (
    <section className="board install-board">
      <Head title={t('l.instDesk')} sub={t('l.instDeskSub')} />
      <div className="mobile-only center">
        <span className="chip warm">{t('l.webApp')}</span>
        <Mascot size={72} />
        <h1>{t('l.instTitle')}</h1>
        <p className="quiet">{t('l.instLead')}</p>
        {['l.s1', 'l.s2', 'l.s3'].map((k, i) => (
          <article key={k} className="card att-row"><span className="chip warm">{i + 1}</span><div><strong>{t(k)}</strong><p className="quiet">{t(`${k}d`)}</p></div></article>
        ))}
        <button type="button" className="button block" onClick={install}>{state === 'ready' ? t('l.instNow') : t('install.manualAction')}</button>
        {note ? <p className="quiet">{note}</p> : null}
        <button type="button" className="text-button" onClick={later}>{t('l.later')}</button>
      </div>
      <article className="card desktop-only lib-banner">
        <img className="install-photo" src="/photos/afrique/etudiant-etude_01.webp" alt="" width="640" height="800" />
        <div>
          <Mascot size={48} />
          <h2>{t('l.reviseAnywhere')}</h2>
          <p>{t('l.d1')}</p><p>{t('l.d2')}</p><p>{t('l.d3')}</p>
          {note ? <p className="quiet">{note}</p> : null}
          <div className="remind-actions">
            <button type="button" className="button" onClick={install}>{t('l.instDevice')}<ArrowRight size={16} /></button>
            <button type="button" className="button ghost" onClick={later}>{t('l.laterShort')}</button>
          </div>
        </div>
      </article>
    </section>
  )
}

export function BoardReminders() {
  const { t } = useI18n()
  const rows = [['meetings', 'l.r1', 'l.r1d'], ['revise', 'l.r2', 'l.r2d'], ['inbox', 'l.r3', 'l.r3d']]
  const [prefs, setPrefs] = useState(() => {
    try { return JSON.parse(localStorage.getItem('kam-reminders') || '{"meetings":true,"revise":true,"inbox":true}') } catch { return { meetings: true, revise: true, inbox: true } }
  })
  const [note, setNote] = useState('')
  function toggle(key) {
    setPrefs((current) => {
      const next = { ...current, [key]: !current[key] }
      try { localStorage.setItem('kam-reminders', JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }
  async function enable() {
    try { localStorage.setItem('kam-reminders', JSON.stringify(prefs)) } catch { /* ignore */ }
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      await Notification.requestPermission()
    }
    setNote(t('reminders.saved'))
    navigate('/settings')
  }
  return (
    <section className="board">
      <Head title={t('l.remDesk')} sub={t('l.remDeskSub')} />
      <div className="center mobile-only">
        <Mascot size={72} />
        <h1>{t('l.missTitle')}</h1>
      </div>
      <article className="card center-card remind-card">
        <div className="desktop-only remind-title"><Mascot size={48} /><h2>{t('l.chooseAttn')}</h2></div>
        {rows.map(([key, a, b]) => (
          <button key={key} type="button" className="remind-row card" aria-pressed={Boolean(prefs[key])} onClick={() => toggle(key)}>
            <div><strong className="desktop-only">{t(a)}</strong><strong className="mobile-only">{t(`${a}m`)}</strong><p className="quiet desktop-only">{t(b)}</p><p className="quiet mobile-only">{t(`${b}m`)}</p></div>
            <span className="switch" aria-checked={Boolean(prefs[key])}><i /></span>
          </button>
        ))}
        {note ? <p className="quiet">{note}</p> : null}
        <div className="remind-actions">
          <button type="button" className="button desktop-only" onClick={enable}>{t('l.enable')}<ArrowRight size={16} /></button>
          <button type="button" className="button ghost desktop-only" onClick={() => navigate('/home')}>{t('l.skipNow')}</button>
        </div>
        <button type="button" className="button block mobile-only" onClick={enable}>{t('l.enableMobile')}<ArrowRight size={16} /></button>
      </article>
    </section>
  )
}

export function BoardHistory() {
  const { t } = useI18n()
  const rows = [
    ['l.crea', 'l.h1', 'l.h1t', 'l.h1m', 'ok'],
    ['l.lock', 'l.h2', 'l.h2t', 'l.h2m', ''],
    ['l.mod', 'l.h3', 'l.h3t', 'l.h3m', 'warm'],
    ['l.del', 'l.h4', 'l.h4t', 'l.h4m', 'bad-soft'],
  ]
  return (
    <section className="board">
      <Head title={t('l.histDesk')} sub={t('l.histDeskSub')} right={<button type="button" className="button dark">{t('l.export')}</button>} />
      <div className="bento2">
        <div>
          {rows.map(([kind, hash, title, meta, tone]) => (
            <article key={hash} className={`card${tone === 'warm' ? ' selected-hist desktop-selected' : ''}`}>
              <div className="bar"><span className={`chip ${tone}`}>{t(kind)}</span><span className="quiet">{t(hash)}</span></div>
              <strong>{t(title)}</strong>
              <p className="quiet">{t(meta)}</p>
            </article>
          ))}
        </div>
        <article className="card desktop-only lock-card history-diff">
          <span className="chip warm">{t('l.diff')}</span>
          <h2>{t('l.roomChange')}</h2>
          <p className="bad-row">{t('l.diffMinus')}</p>
          <p className="ok-row">{t('l.diffPlus')}</p>
          <p>{t('l.print')}</p>
          <span className="chip chain-chip"><Check size={14} /> {t('l.chain')}</span>
          <button type="button" className="button soft">{t('l.close')}</button>
        </article>
      </div>
    </section>
  )
}

export function BoardInvite() {
  const { t } = useI18n()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [accepted, setAccepted] = useState('')
  const [busy, setBusy] = useState(false)
  if (accepted) return <Register presetInvite={accepted} />
  async function validate(event) {
    event.preventDefault()
    const value = code.trim().toUpperCase()
    if (!value) {
      setError(t('l.codeEmpty'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await api(`/api/auth/invite/${encodeURIComponent(value)}`)
      setAccepted(value)
    } catch {
      setError(t('l.codeMiss'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="board invite-board">
      <h1>{t('l.join')}</h1>
      <p className="quiet">{t('l.step13')}</p>
      <BrandMark size={56} />
      <h2>{t('l.enterCode')}</h2>
      <p className="quiet">{t('l.askCode')}</p>
      <form onSubmit={validate}>
        <input className="code-field" value={code} onChange={(event) => { setCode(event.target.value); setError('') }} autoCapitalize="characters" autoComplete="off" aria-label={t('l.enterCode')} />
        {error ? <div className="bad-row invite-error"><AlertTriangle size={16} /><div><strong>{error}</strong><p>{t('l.codeHint')}</p></div></div> : null}
        <button type="submit" className="button block" disabled={busy}>{t('l.validate')}</button>
      </form>
      <a className="button ghost block" href="/" onClick={go('/')}>{t('l.cancelBack')}</a>
    </section>
  )
}

const TOUR_STEPS = [
  { title: 'onboard.s1.title', body: 'onboard.s1.body', photo: '/photos/afrique/campus_02.webp' },
  { title: 'l.tourTitle', body: 'l.tourBody', photo: '/photos/afrique/etudiant-etude_03.webp' },
  { title: 'onboard.s3.title', body: 'onboard.s3.body', photo: '/photos/afrique/bibliotheque_01.webp' },
]

export function BoardTour() {
  const { t } = useI18n()
  const [step, setStep] = useState(1)
  const slide = TOUR_STEPS[step - 1]
  useEffect(() => {
    document.documentElement.dataset.tourStep = String(step)
    window.dispatchEvent(new Event('kam-tour-step'))
    return () => { delete document.documentElement.dataset.tourStep }
  }, [step])
  function finish() {
    let id = 'anon'
    try { id = localStorage.getItem('kam-user-id') || 'anon' } catch { /* ignore */ }
    markTourDone(id)
    navigate('/home')
  }
  return (
    <section className="board tour-board">
      <p className="eyebrow">{t('onboard.step', { n: String(step) })}</p>
      <Mascot state="point" size={56} />
      <img className="meet-photo tour-photo" src={slide.photo} srcSet={`${slide.photo.replace('.webp', '-480.webp')} 480w, ${slide.photo} 960w`} sizes="(max-width: 720px) 92vw, 420px" alt="" width="960" height="720" />
      <h1>{t(slide.title)}</h1>
      <p>{t(slide.body)}</p>
      <div className="day-dots" aria-hidden="true">
        {[1, 2, 3].map((n) => <span key={n} className={n === step ? 'on' : ''} />)}
      </div>
      <button type="button" className="button block" onClick={() => (step === 3 ? finish() : setStep(step + 1))}>
        {step === 3 ? t('tour.done') : t('onboard.next', { n: String(step) })}
      </button>
      {step === 1 ? null : <button type="button" className="button ghost block" onClick={() => setStep(step - 1)}>{t('l.prev')}</button>}
      <button type="button" className="text-button tour-skip" onClick={finish}>{t('l.skipTour')}</button>
    </section>
  )
}

export function BoardTable() {
  const { t } = useI18n()
  return (
    <section className="board table-board">
      <Head title={t('l.tableDesk')} sub={t('l.tableDeskSub')} right={<span><Flag size={14} /> {t('r.reportQ')}</span>} />
      <article className="card">
        <div className="theme-row desktop-only">
          <span className="chip ok">{t('l.step1ok')}</span>
          <span className="chip dark-chip">{t('l.step2now')}</span>
          <span className="chip">{t('l.tblStep3')}</span>
          <span className="chip">{t('l.tblStep4')}</span>
        </div>
        <h2 className="mobile-only">{t('l.fillTable')}</h2>
        <p className="accent mobile-only">{t('l.grammar')}</p>
        <p className="accent desktop-only">{t('l.grammarDesk')}</p>
      </article>
      <article className="card table-card">
      <table className="ll-table">
        <thead><tr><th className="mobile-only">{t('l.nt')}</th><th className="desktop-only">{t('l.ntDesk')}</th><th>{t('l.id')}</th><th>{t('l.plus')}</th><th>{t('l.dollar')}</th></tr></thead>
        <tbody>
          <tr><td>{t('l.rowE')}</td><td className="ok-row"><Check size={14} /> {t('l.cellE')}</td><td className="mobile-only">{t('l.dot')}</td><td className="desktop-only">{t('l.empty')}</td><td className="mobile-only">{t('l.dot')}</td><td className="desktop-only">{t('l.empty')}</td></tr>
          <tr><td>{t('l.rowEp')}</td><td className="mobile-only">{t('l.dot')}</td><td className="desktop-only">{t('l.empty')}</td><td className="hot">{t('l.cellEp')}</td><td className="ok-row">{t('l.cellEps')}</td></tr>
          <tr className="desktop-only"><td>{t('l.rowT')}</td><td className="ok-row"><Check size={14} /> {t('l.cellT')}</td><td>{t('l.empty')}</td><td>{t('l.empty')}</td></tr>
        </tbody>
      </table>
      </article>
      <p className="ok-row mobile-only step-ok"><Check size={14} /> {t('l.stepOk')}</p>
      <p className="quiet desktop-only">{t('l.kmeansNote')}</p>
      <button type="button" className="button block mobile-only">{t('l.check2')}</button>
      <div className="actions desktop-only">
        <button type="button" className="button">{t('l.check2Desk')}<ArrowRight size={16} /></button>
        <button type="button" className="button ghost">{t('l.seeIndex')}</button>
      </div>
    </section>
  )
}

export function BoardPaper() {
  const { t } = useI18n()
  return (
    <section className="board paper-board">
      <Head title={t('l.paperDesk')} sub={t('l.paperDeskSub')} right={<span>{t('r.reportQ')}</span>} />
      <div className="bento2">
        <article className="card">
          <p className="accent mobile-only">{t('l.solve')}</p>
          <p className="accent desktop-only">{t('l.paperCopy')}</p>
          <p className="mobile-only paper-q">{t('l.paperQ')}</p>
          <p className="desktop-only">{t('l.paperEnonce')}</p>
          <div className="paper-shot">
            <img className="meet-photo" src="/photos/afrique/etudiant-etude_01.webp" alt="" />
            <span className="chip dark-chip mobile-only">{t('l.photoJoined')}</span>
          </div>
          <button type="button" className="button ghost desktop-only">{t('l.changePhoto')}</button>
        </article>
        <article className="card">
          <p className="mobile-only">{t('l.compare')}</p>
          <p className="desktop-only">{t('l.corrGrid')}</p>
          <p className="note desktop-only">{t('l.corrText')}</p>
          <label className="ok-row paper-row"><SquareCheck size={16} /> <span>{t('l.g1')}</span> <strong>{t('l.pts')}</strong></label>
          <label className="ok-row paper-row"><SquareCheck size={16} /> <span>{t('l.g2')}</span> <strong>{t('l.pts')}</strong></label>
          <label className="card paper-row"><Square size={16} /> <span>{t('l.g3')}</span> <strong>{t('l.pts')}</strong></label>
          <p className="accent mobile-only score-note">{t('l.score')}</p>
          <p className="accent desktop-only">{t('l.scoreDesk')}</p>
          <button type="button" className="button block mobile-only">{t('l.validateSelf')}</button>
          <button type="button" className="button block desktop-only">{t('l.validateSelfDesk')}<ArrowRight size={16} /></button>
        </article>
      </div>
    </section>
  )
}

export function BoardMixed() {
  const { t } = useI18n()
  return (
    <section className="board mix-board">
      <Head title={t('l.mixDesk')} sub={t('l.mixDeskSub')} right={<span className="chip warm"><Clock size={14} /> {t('l.clock')}</span>} />
      <article className="jhero mix-hero">
        <div className="mix-copy">
          <strong className="jnum mobile-only">{t('l.mixResult')} {t('l.mixScore')}</strong>
          <div className="desktop-only mix-desk-line"><strong className="jnum">{t('l.scoreMix')}</strong><span>{t('l.mixDone')}</span></div>
          <p className="mobile-only accent">{t('l.mixParts')}</p>
          <p className="desktop-only">{t('l.mixPartsDesk')}</p>
          <div className="meter"><span style={{ width: '78%' }} /></div>
        </div>
      </article>
      <div className="mobile-only">
        <article className="card mix-part"><div><strong>{t('l.partA')}</strong><p className="quiet">{t('l.partAd')}</p></div><span className="chip ok">{t('l.partAs')}</span></article>
        <article className="card mix-part"><div><strong>{t('l.partB')}</strong><p className="quiet"><MathText text={t('l.partBd')} /></p></div><span className="chip warm">{t('l.partBs')}</span></article>
        <article className="card mix-part"><div><strong>{t('l.partP')}</strong><p className="quiet">{t('l.partPd')}</p></div><span className="chip warm">{t('l.partPs')}</span></article>
        <button type="button" className="button block">{t('l.reviewMix')}<ArrowRight size={16} /></button>
      </div>
      <div className="desktop-only">
        <div className="bento3">
          <article className="card mix-desk-part"><span className="chip ok">{t('l.partAPts')}</span><strong>{t('l.partADesk')}</strong><p className="quiet">{t('l.partAdDesk')}</p></article>
          <article className="card mix-desk-part"><span className="chip warm">{t('l.partBs')}</span><strong>{t('l.partB1')}</strong><p className="quiet"><MathText text={t('l.partB1d')} /></p></article>
          <article className="card mix-desk-part"><span className="chip warm">{t('l.partPs')}</span><strong>{t('l.partB2')}</strong><p className="quiet">{t('l.partB2d')}</p></article>
        </div>
        <article className="card">
          <strong>{t('l.mixNotebook')}</strong>
          <p className="quiet">{t('l.mixNotebookBody')}</p>
          <div className="actions">
            <button type="button" className="button">{t('l.fixMix')}<ArrowRight size={16} /></button>
            <button type="button" className="button ghost">{t('l.redoMix')}</button>
          </div>
        </article>
      </div>
    </section>
  )
}

export function darkHome() {
  return resolvedTheme() === 'dark'
}
