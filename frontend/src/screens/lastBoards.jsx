import { AlertTriangle, ArrowRight, Check, Flag } from 'lucide-react'
import { useI18n } from '../i18n.js'
import { Mascot } from '../mascot.jsx'
import { resolvedTheme } from '../theme.js'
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
    <section className="board">
      <Head title={t('l.planTitle')} sub={t('l.planSub')} right={<><span>{t('b.help')}</span><button type="button" className="button ghost">{t('l.cancelEsc')}</button></>} />
      <div className="stepper mobile-only">
        {steps.map((key, i) => (
          <span key={key} className={i === 1 ? 'now' : i === 0 ? 'done' : ''}>{i === 0 ? <Check size={14} /> : t(`l.n${i + 1}`)}<small>{t(key)}</small></span>
        ))}
      </div>
      <div className="theme-row desktop-only">
        <span className="chip ok">{t('l.stepSujet')}</span>
        <span className="chip warm">{t('l.stepGroupe')}</span>
        <span className="chip">{t('l.step3')}</span>
        <span className="chip">{t('l.step4')}</span>
        <span className="chip">{t('l.step5')}</span>
      </div>
      <div className="bento2">
        <article className="card">
          <h2>{t('l.who')}</h2>
          <button type="button" className="choice-card picked"><Check size={14} /> <span><strong>{t('l.allPromo')}</strong><small>{t('l.allLead')}</small></span></button>
          <button type="button" className="choice-card"><span><strong>{t('l.proj')}</strong><small>{t('l.projLead')}</small></span></button>
          <button type="button" className="choice-card"><span><strong>{t('l.subg')}</strong><small>{t('l.subgLead')}</small></span></button>
          <div className="actions">
            <button type="button" className="button ghost">{t('l.cancel')}</button>
            <a className="button" href="/announce/slots" onClick={go('/announce/slots')}>{t('l.toSlot')}</a>
          </div>
        </article>
        <article className="card desktop-only">
          <img className="meet-photo" src="/photos/meeting-group.webp" alt="" />
          <h2>{t('l.recap')}</h2>
          <div className="ok-row"><strong>{t('l.step5ok')}</strong><p>{t('l.step5body')}</p></div>
        </article>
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
    <section className="board">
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
    <section className="board">
      <Head title={t('l.ovDesk')} sub={t('l.ovDeskSub')} />
      <article className="card hot">
        <span className="chip warm"><AlertTriangle size={14} /> {t('l.overlap')}</span>
        <h2 className="mobile-only">{t('l.mlTd')}</h2>
        <h2 className="desktop-only">{t('l.ovDeskTitle')}</h2>
        <p className="mobile-only">{t('l.ovBody')}</p>
        <div className="actions">
          <button type="button" className="button ghost">{t('l.changeTime')}</button>
          <button type="button" className="button">{t('l.acceptOv')}</button>
        </div>
      </article>
      <article className="card">
        <strong>{t('l.justify')}</strong>
        <textarea className="bad-field" />
        <p className="bad-row">{t('l.required')}</p>
      </article>
    </section>
  )
}

export function BoardOffline() {
  const { t } = useI18n()
  return (
    <section className="board">
      <div className="offline-banner mobile-only"><span>{t('l.offBanner')}</span><button type="button" className="button">{t('l.retry')}</button></div>
      <Head title={t('l.offDesk')} sub={t('l.offDeskSub')} right={<button type="button" className="button">{t('l.retrySave')}</button>} />
      <p className="hot desktop-only">{t('l.offWide')}</p>
      <h1 className="mobile-only">{t('l.offTitle')}</h1>
      <div className="bento2">
        <article className="card">
          <img className="meet-photo" src="/photos/library-hero.webp" alt="" />
          <h2>{t('l.noNet')}</h2>
          <p>{t('l.coursesStay')}</p>
          <button type="button" className="button">{t('l.checkNet')}</button>
        </article>
        <article className="card desktop-only">
          <h2>{t('l.cache')}</h2>
          <p>{t('l.cache1')}</p><p>{t('l.cache2')}</p><p>{t('l.cache3')}</p>
        </article>
      </div>
      <article className="card mobile-only"><strong>{t('l.c1')}</strong><p className="ok">{t('l.c1s')}</p></article>
      <article className="card mobile-only"><strong>{t('l.c2')}</strong><p className="ok">{t('l.c2s')}</p></article>
      <article className="card mobile-only"><strong>{t('l.c3')}</strong><p className="accent">{t('l.c3s')}</p></article>
    </section>
  )
}

export function BoardInstall() {
  const { t } = useI18n()
  return (
    <section className="board install-board">
      <Head title={t('l.instDesk')} sub={t('l.instDeskSub')} />
      <div className="mobile-only center">
        <span className="chip warm">{t('l.webApp')}</span>
        <Mascot size={88} />
        <h1>{t('l.instTitle')}</h1>
        <p className="quiet">{t('l.instLead')}</p>
        {['l.s1', 'l.s2', 'l.s3'].map((k, i) => (
          <article key={k} className="card att-row"><span className="chip warm">{i + 1}</span><div><strong>{t(k)}</strong><p className="quiet">{t(`${k}d`)}</p></div></article>
        ))}
        <button type="button" className="button block">{t('l.instNow')}</button>
        <p>{t('l.later')}</p>
      </div>
      <article className="card desktop-only lib-banner">
        <img src="/photos/paper-copy.webp" alt="" />
        <div>
          <Mascot size={64} />
          <h2>{t('l.reviseAnywhere')}</h2>
          <p>{t('l.d1')}</p><p>{t('l.d2')}</p><p>{t('l.d3')}</p>
          <button type="button" className="button">{t('l.instDevice')}<ArrowRight size={16} /></button>
          <button type="button" className="button ghost">{t('l.laterShort')}</button>
        </div>
      </article>
    </section>
  )
}

export function BoardReminders() {
  const { t } = useI18n()
  const rows = [['l.r1', 'l.r1d'], ['l.r2', 'l.r2d'], ['l.r3', 'l.r3d']]
  return (
    <section className="board">
      <Head title={t('l.remDesk')} sub={t('l.remDeskSub')} />
      <div className="center mobile-only">
        <Mascot size={88} />
        <h1>{t('l.missTitle')}</h1>
      </div>
      <article className="card center-card">
        <div className="desktop-only center"><Mascot size={64} /><h2>{t('l.chooseAttn')}</h2></div>
        {rows.map(([a, b]) => (
          <div key={a} className="bar card"><div><strong>{t(a)}</strong><p className="quiet">{t(b)}</p></div><span className="switch" aria-checked="true"><i /></span></div>
        ))}
        <button type="button" className="button block">{t('l.enable')}<ArrowRight size={16} /></button>
        <button type="button" className="button ghost block desktop-only">{t('l.skipNow')}</button>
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
    ['l.del', 'l.h4', 'l.h4t', 'l.h4m', 'bad'],
  ]
  return (
    <section className="board">
      <Head title={t('l.histDesk')} sub={t('l.histDeskSub')} right={<button type="button" className="button dark">{t('l.export')}</button>} />
      <div className="bento2">
        <div>
          {rows.map(([kind, hash, title, meta, tone]) => (
            <article key={hash} className={`card${hash === 'l.h3' ? ' hot' : ''}`}>
              <div className="bar"><span className={`chip ${tone}`}>{t(kind)}</span><span className="quiet">{t(hash)}</span></div>
              <strong>{t(title)}</strong>
              <p className="quiet">{t(meta)}</p>
            </article>
          ))}
        </div>
        <article className="card desktop-only lock-card">
          <span className="chip warm">{t('l.diff')}</span>
          <h2>{t('l.roomChange')}</h2>
          <p className="bad-row">{t('l.diffMinus')}</p>
          <p className="ok-row">{t('l.diffPlus')}</p>
          <p>{t('l.print')}</p>
          <span className="chip ok">{t('l.chain')}</span>
          <button type="button" className="button ghost">{t('l.close')}</button>
        </article>
      </div>
    </section>
  )
}

export function BoardInvite() {
  const { t } = useI18n()
  return (
    <section className="board invite-board">
      <h1>{t('l.join')}</h1>
      <p className="quiet">{t('l.step13')}</p>
      <BrandMark size={56} />
      <h2>{t('l.enterCode')}</h2>
      <p className="quiet">{t('l.askCode')}</p>
      <input className="code-field" defaultValue={t('l.codeShow')} />
      <div className="bad-row"><AlertTriangle size={16} /><strong>{t('l.codeMiss')}</strong><p>{t('l.codeHint')}</p></div>
      <button type="button" className="button block">{t('l.validate')}</button>
      <a className="button ghost block" href="/" onClick={go('/')}>{t('l.cancelBack')}</a>
    </section>
  )
}

export function BoardTour() {
  const { t } = useI18n()
  return (
    <section className="board">
      <img className="meet-photo" src="/photos/onboarding.webp" alt="" />
      <h1>{t('l.tourTitle')}</h1>
      <p>{t('l.tourBody')}</p>
      <div className="day-dots"><span /><span className="on" /><span /></div>
      <button type="button" className="button block">{t('l.next33')}</button>
      <button type="button" className="button ghost block">{t('l.prev')}</button>
    </section>
  )
}

export function BoardTable() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('l.tableDesk')} sub={t('l.tableDeskSub')} right={<span><Flag size={14} /> {t('r.reportQ')}</span>} />
      <article className="card">
        <h2>{t('l.fillTable')}</h2>
        <p className="accent"><MathText text={t('l.grammar')} /></p>
      </article>
      <table className="ll-table">
        <thead><tr><th>{t('l.nt')}</th><th>{t('l.id')}</th><th>{t('l.plus')}</th><th>{t('l.dollar')}</th></tr></thead>
        <tbody>
          <tr><td>{t('l.rowE')}</td><td className="ok-row">{t('l.cellE')}</td><td>{t('l.dot')}</td><td>{t('l.dot')}</td></tr>
          <tr><td>{t('l.rowEp')}</td><td>{t('l.dot')}</td><td className="hot">{t('l.cellEp')}</td><td className="ok-row">{t('l.cellEps')}</td></tr>
        </tbody>
      </table>
      <p className="ok-row">{t('l.stepOk')}</p>
      <button type="button" className="button block">{t('l.check2')}</button>
    </section>
  )
}

export function BoardPaper() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('l.paperDesk')} sub={t('l.paperDeskSub')} right={<span>{t('r.reportQ')}</span>} />
      <div className="bento2">
        <article className="card">
          <p className="accent">{t('l.solve')}</p>
          <p>{t('l.paperQ')}</p>
          <img className="meet-photo" src="/photos/paper-copy.webp" alt="" />
          <span className="chip dark-chip">{t('l.photoJoined')}</span>
        </article>
        <article className="card">
          <p>{t('l.compare')}</p>
          <label className="ok-row"><input type="checkbox" defaultChecked /> {t('l.g1')} <strong>{t('l.pts')}</strong></label>
          <label className="ok-row"><input type="checkbox" defaultChecked /> {t('l.g2')} <strong>{t('l.pts')}</strong></label>
          <label className="card"><input type="checkbox" /> {t('l.g3')} <strong>{t('l.pts')}</strong></label>
          <p className="accent">{t('l.score')}</p>
          <button type="button" className="button block">{t('l.validateSelf')}</button>
        </article>
      </div>
    </section>
  )
}

export function BoardMixed() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('l.mixDesk')} sub={t('l.mixDeskSub')} right={<span className="chip warm">{t('l.clock')}</span>} />
      <article className="jhero">
        <strong className="jnum">{t('l.scoreMix')}</strong>
        <p>{t('l.mixParts')}</p>
        <div className="meter"><span style={{ width: '78%' }} /></div>
      </article>
      <article className="card"><strong>{t('l.partA')}</strong><p className="quiet">{t('l.partAd')}</p><span className="chip ok">{t('l.partAs')}</span></article>
      <article className="card"><strong>{t('l.partB')}</strong><p className="quiet"><MathText text={t('l.partBd')} /></p><span className="chip warm">{t('l.partBs')}</span></article>
      <article className="card"><strong>{t('l.partP')}</strong><p className="quiet">{t('l.partPd')}</p><span className="chip warm">{t('l.partPs')}</span></article>
      <button type="button" className="button block">{t('l.reviewMix')}<ArrowRight size={16} /></button>
    </section>
  )
}

export function darkHome() {
  return resolvedTheme() === 'dark'
}
