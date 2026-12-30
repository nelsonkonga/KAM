import { ArrowRight, Check, X } from 'lucide-react'
import { useI18n } from '../i18n.js'
import { Mascot } from '../mascot.jsx'
import { go } from '../ui.jsx'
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

export function BoardAgenda() {
  const { t } = useI18n()
  const days = [['Lun', '28'], ['Mar', '29'], ['Mer', '30'], ['Jeu', '31'], ['Ven', '01'], ['Sam', '02'], ['Dim', '03']]
  const rows = [
    ['08:00', '10:00', 'r.ag1', 'r.ag1p', 'b.officiel', 'dark'],
    ['10:30', '12:30', 'r.ag2', 'r.ag2p', 'b.etabli', 'mid'],
    ['14:00', '16:00', 'r.ag3', 'r.ag3p', 'b.notes', 'soft'],
    ['16:30', '18:00', 'r.ag4', 'r.ag4p', 'b.overlap', 'accent'],
  ]
  return (
    <section className="board">
      <Head title={t('r.agDesk')} sub={t('r.agDeskSub')} right={<a className="button" href="/announce" onClick={go('/announce')}>{t('r.plan')}</a>} />
      <div className="day-chips">
        {days.map(([wd, num]) => (
          <button key={num} type="button" className={`day-chip${num === '29' ? ' on' : ''}`}><span>{wd}</span><strong>{num}</strong></button>
        ))}
      </div>
      <div className="agenda-layout">
        <div className="agenda-list">
          {rows.map(([a, b, title, place, badge, tone]) => (
            <article key={title} className="time-card">
              <div className={`time-box ${tone}`}><span>{a}</span><span>{b}</span></div>
              <div className="time-copy"><strong>{t(title)}</strong><p className="quiet">{t(place)}</p><span className={`chip${tone === 'accent' ? ' warm' : ''}`}>{t(badge)}</span></div>
            </article>
          ))}
        </div>
        <aside className="agenda-side">
          <img src="/photos/agenda-next.webp" alt="" />
          <p>{t('r.nextRoom')}</p>
          <img src="/photos/agenda-sport.webp" alt="" />
          <p className="sport-cap">{t('r.sportCap')}</p>
        </aside>
      </div>
    </section>
  )
}

export function BoardMeeting() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('r.meetDesk')} sub={t('r.meetDeskSub')} right={<button type="button" className="button">{t('r.sheet')}<ArrowRight size={16} /></button>} />
      <div className="meet-split">
        <img className="meet-photo" src="/photos/meeting-group.webp" alt="" />
        <article className="card desktop-only">
          <span className="chip">{t('b.officiel')}</span> <span className="chip ok">{t('r.editLeft')}</span>
          <h2>{t('r.order')}</h2>
          <p>{t('r.ord1')}</p><p>{t('r.ord2')}</p><p>{t('r.ord3')}</p>
        </article>
      </div>
      <article className="card mobile-only">
        <span className="chip">{t('b.etabli')}</span> <span className="chip ok">{t('r.edit48')}</span>
        <h2>{t('r.meetTitle')}</h2>
        <p className="quiet">{t('r.meetMeta')}</p>
      </article>
      <article className="card">
        <strong>{t('r.people')}</strong>
        <div className="avatars">{[1, 2, 3, 4].map((n) => <img key={n} src={`/photos/avatar-0${n}.webp`} alt="" />)}</div>
      </article>
      <a className="button block mobile-only" href="/attendance" onClick={go('/attendance')}>{t('r.openSheet')}<ArrowRight size={16} /></a>
    </section>
  )
}

export function BoardAttendance() {
  const { t } = useI18n()
  const rows = [
    ['r.n1', '21P014', false],
    ['r.n2', '21P028', false],
    ['r.n3', '21P041', true],
    ['r.n4', '21P053', false],
    ['r.n5', '21P089', true],
  ]
  return (
    <section className="board">
      <Head title={t('r.attDesk')} sub={t('r.attDeskSub')} right={<button type="button" className="button">{t('r.lockSheet')}</button>} />
      <div className="att-split">
        <div>
          {rows.map(([name, id, absent], i) => (
            <article key={id} className={`card att-row${absent ? ' absent' : ''}`}>
              <img src={`/photos/avatar-0${i + 1}.webp`} alt="" />
              <div><strong>{t(name)}</strong><p className="quiet">{t('r.mat')} {id}</p></div>
              <span className={`chip${absent ? ' bad' : ' ok'}`}>{absent ? <X size={12} /> : <Check size={12} />} {absent ? t('r.absent') : t('r.present')}</span>
            </article>
          ))}
        </div>
        <article className="card desktop-only lock-card">
          <span className="chip dark-chip">{t('r.irreversible')}</span>
          <h2>{t('r.confirmLock')}</h2>
          <p>{t('r.lockBody')}</p>
          <div className="actions"><button type="button" className="button ghost">{t('r.cancel')}</button><button type="button" className="button">{t('r.confirmLockBtn')}<ArrowRight size={16} /></button></div>
        </article>
      </div>
      <button type="button" className="button block mobile-only">{t('r.lock72')}</button>
    </section>
  )
}

export function BoardInbox() {
  const { t } = useI18n()
  const cards = [
    ['r.urg', 'r.ago12', 'r.in1', 'r.in1d', true],
    ['b.officiel', 'r.ago2h', 'r.in2', 'r.in2d', false],
    ['b.overlap', 'r.yest', 'r.in3', 'r.in3d', false],
  ]
  return (
    <section className="board">
      <Head title={t('r.inboxDesk')} sub={t('r.inboxDeskSub')} right={<span className="chip">{t('r.markAll')}</span>} />
      <p className="caps mobile-only">{t('r.todayWeek')}</p>
      <div className="inbox-split">
        <div>
          {cards.map(([chip, when, title, detail, hot]) => (
            <article key={title} className={`card${hot ? ' hot' : ''}`}>
              <div className="bar"><span className={`chip${hot || chip === 'b.overlap' ? ' warm' : ''}`}>{t(chip)}</span><span className="quiet">{t(when)}</span></div>
              <strong>{t(title)}</strong>
              <p className="quiet">{t(detail)}</p>
            </article>
          ))}
        </div>
        <article className="card desktop-only">
          <h2>{t('r.filters')}</h2>
          {['r.f1', 'r.f2', 'r.f3', 'r.f4', 'r.f5'].map((k, i) => <button key={k} type="button" className={`filter${i === 0 ? ' on' : ''}`}>{t(k)}</button>)}
        </article>
      </div>
      <div className="toast mobile-only"><span>{t('r.archived')}</span><button type="button">{t('r.undoShort')}</button></div>
    </section>
  )
}

export function BoardVotes() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('r.voteDesk')} sub={t('r.voteDeskSub')} right={<span>{t('b.help')}</span>} />
      <div className="bento2">
        <article className="card">
          <span className="chip mobile-only">{t('r.voteCount')}</span>
          <h2 className="mobile-only">{t('r.voteQ')}</h2>
          <p className="desktop-only"><strong>{t('r.pickSlot')}</strong></p>
          <button type="button" className="choice-card picked"><Check size={14} /> {t('r.opt1')}</button>
          <button type="button" className="choice-card">{t('r.opt2')}</button>
          <button type="button" className="choice-card">{t('r.opt3')}</button>
          <div className="meter mobile-only"><span style={{ width: '73%' }} /></div>
          <p className="ok mobile-only">{t('r.part')}</p>
        </article>
        <article className="card desktop-only lock-card">
          <span className="chip dark-chip">{t('r.finalVote')}</span>
          <h2>{t('r.confirmVote')}</h2>
          <p>{t('r.voteBody')}</p>
          <div className="actions"><button type="button" className="button ghost">{t('r.cancel')}</button><button type="button" className="button">{t('r.confirmVoteBtn')}</button></div>
        </article>
      </div>
      <button type="button" className="button block mobile-only">{t('r.voteFinal')}<ArrowRight size={16} /></button>
    </section>
  )
}

export function BoardMembers() {
  const { t } = useI18n()
  const rows = [
    ['r.n4', 'r.role1', 'Admin'],
    ['r.n1', 'r.role2', 'r.editor'],
    ['r.n2', 'r.role3', 'r.office'],
    ['r.n3b', 'r.role4', 'r.student'],
  ]
  return (
    <section className="board">
      <Head title={t('r.memDesk')} sub={t('r.memDeskSub')} right={<button type="button" className="button">{t('r.genCode')}</button>} />
      <img className="meet-photo" src="/photos/group-hero.webp" alt="" />
      <div className="member-grid">
        {rows.map(([name, role, pill], i) => (
          <article key={name} className="card att-row">
            <img src={`/photos/avatar-0${i + 1}.webp`} alt="" />
            <div><strong>{t(name)}</strong><p className="quiet">{t(role)}</p></div>
            <span className="chip">{t(pill === 'Admin' ? 'r.adminRole' : pill)}</span>
          </article>
        ))}
      </div>
    </section>
  )
}

export function BoardFeedback() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('r.fbTitle')} sub={t('r.fbDeskSub')} />
      <div className="bento2">
        <article className="card">
          <strong>{t('r.fbKind')}</strong>
          <div className="theme-row"><span className="chip dark-chip">{t('r.problem')}</span><span className="chip">{t('r.idea')}</span><span className="chip">{t('r.question')}</span></div>
          <strong>{t('r.fbWrite')}</strong>
          <textarea defaultValue={t('r.fbSample')} />
          <p className="quiet">{t('r.attach')}</p>
          <div className="bar"><span>{t('r.anon')}</span><span className="switch" aria-checked="true"><i /></span></div>
          <p className="accent">{t('r.sendLater')}</p>
          <div className="actions"><button type="button" className="button ghost">{t('r.cancel')}</button><button type="button" className="button">{t('r.send')}</button></div>
        </article>
        <article className="card desktop-only">
          <span className="chip ok">{t('r.confirmChip')}</span>
          <Mascot size={72} />
          <h2>{t('r.thanks')}</h2>
          <p>{t('r.thanksBody')}</p>
          <a className="button dark" href="/feedback/mine" onClick={go('/feedback/mine')}>{t('r.seeMine')}<ArrowRight size={16} /></a>
        </article>
      </div>
    </section>
  )
}

export function BoardFormat() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('r.fmtDesk')} sub={t('r.fmtDeskSub')} />
      <article className="jhero mobile-only">
        <span className="chip warm">{t('r.mixedExam')}</span>
        <h2>{t('r.mixShare')}</h2>
        <p><MathText text={t('r.mixLead')} /></p>
      </article>
      <p className="mobile-only"><strong>{t('r.pickTrain')}</strong></p>
      <div className="bento2">
        {[
          ['r.fmt1', 'r.fmt1d', true],
          ['r.fmt2', 'r.fmt2d', false],
          ['r.fmt3', 'r.fmt3d', false],
          ['r.fmt4', 'r.fmt4d', false],
        ].map(([title, lead, on]) => (
          <article key={title} className={`card${on ? ' featured' : ''}`}>
            <strong className={on ? 'accent' : ''}><MathText text={t(title)} /></strong>
            <p className="quiet"><MathText text={t(lead)} /></p>
          </article>
        ))}
      </div>
    </section>
  )
}

export function BoardShort() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('r.shortDesk')} sub={t('r.shortDeskSub')} right={<span>{t('r.reportQ')}</span>} />
      <article className="card">
        <h2><MathText text={t('r.shortQ')} /></h2>
        <p>{t('r.yourAnswer')}</p>
        <p className="note">{t('r.shortA')}</p>
        <div className="ok-row"><strong>{t('r.model')}</strong><p><MathText text={t('r.shortC')} /></p></div>
        <p>{t('r.rateSelf')}</p>
        <div className="conf-row">
          <button type="button" className="conf good">{t('r.juste')}</button>
          <button type="button" className="conf mid">{t('r.half')}</button>
          <button type="button" className="conf bad">{t('r.faux')}</button>
        </div>
        <p className="quiet">{t('r.shortNote')}</p>
      </article>
    </section>
  )
}

export function BoardCalc() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('r.calcDesk')} sub={t('r.calcDeskSub')} right={<span>{t('r.reportQ')}</span>} />
      <div className="bento2">
        <article className="card">
          <h2>{t('r.calcQ')}</h2>
          <p className="note accent"><MathText text={t('r.calcF')} /></p>
          <p className="quiet">{t('r.tol')}</p>
          <p>{t('r.numAnswer')}</p>
          <input defaultValue="64 %" />
          <article className="card due-tile"><strong>{t('r.step1')}</strong><p><MathText text={t('r.step1b')} /></p></article>
          <button type="button" className="button ghost">{t('r.see2')}</button>
          <button type="button" className="button block">{t('r.checkCalc')}</button>
        </article>
        <article className="card desktop-only">
          <h2>{t('r.helps')}</h2>
          <p>{t('r.helpLead')}</p>
          <div className="note"><strong>{t('r.stepOpen')}</strong><p><MathText text={t('r.stepOpenB')} /></p></div>
          <button type="button" className="button ghost">{t('r.see2')}</button>
        </article>
      </div>
    </section>
  )
}
