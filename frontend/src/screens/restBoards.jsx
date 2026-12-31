import { ArrowRight, Check, Circle, CircleHelp, Clock, Flag, Lightbulb, Lock, Target, X } from 'lucide-react'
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
    ['10:30', '12:30', 'r.ag2', 'r.ag2p', 'b.etabli', 'grey'],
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
          {rows.map(([a, b, title, place, badge, tone, deskStart]) => (
            <article key={title} className="time-card">
              <div className={`time-box ${tone}`}><span className="mobile-only">{a}</span><span className="desktop-only">{deskStart || a}</span><span>{b}</span></div>
              <div className="time-copy"><strong>{t(title)}</strong><p className="quiet">{t(place)}</p><span className={`chip${tone === 'accent' ? ' warm' : ''}`}>{t(badge)}</span></div>
            </article>
          ))}
        </div>
        <aside className="agenda-side">
          <img src="/photos/afrique/etudiants-cours_01.webp" alt="" />
          <p>{t('r.nextRoom')}</p>
          <img src="/photos/afrique/sport_01.webp" alt="" />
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
        <img className="meet-photo" src="/photos/afrique/reunions_01.webp" alt="" />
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
        <strong className="mobile-only">{t('r.people')}</strong>
        <strong className="desktop-only">{t('r.peopleDesk')}</strong>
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
    <section className="board attend-board">
      <Head title={t('r.attDesk')} sub={t('r.attDeskSub')} right={<button type="button" className="button">{t('r.lockSheet')}</button>} />
      <div className="att-split">
        <div>
          {rows.map(([name, id, absent], i) => (
            <article key={id} className={`card att-row${absent ? ' absent' : ''}`}>
              <img src={i === 4 ? '/photos/avatar-01.webp' : `/photos/avatar-0${i + 1}.webp`} alt="" />
              <div><strong>{t(name)}</strong><p className="quiet"><span className="desktop-only">{t('r.mat')} </span>{id}</p></div>
              <span className={`chip${absent ? ' bad' : ' ok'}`}>{absent ? <X size={12} /> : <Check size={12} />} {absent ? t('r.absent') : t('r.present')}</span>
            </article>
          ))}
        </div>
        <article className="card desktop-only lock-card">
          <span className="chip dark-chip">{t('r.irreversible')}</span>
          <h2>{t('r.confirmLock')}</h2>
          <p>{t('r.lockBody')}</p>
          <div className="actions"><button type="button" className="button ghost">{t('r.cancel')}</button><button type="button" className="button">{t('r.confirmLockBtn')}</button></div>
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
    <section className="board inbox-board">
      <Head title={t('r.inboxDesk')} sub={t('r.inboxDeskSub')} right={<span className="quiet">{t('r.markAll')}</span>} />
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
    <section className="board vote-board">
      <Head title={t('r.voteDesk')} sub={t('r.voteDeskSub')} right={<span className="help-chip"><CircleHelp size={14} /> {t('b.help')}</span>} />
      <div className="bento2">
        <article className="card">
          <span className="chip mobile-only">{t('r.voteCount')}</span>
          <h2 className="mobile-only">{t('r.voteQ')}</h2>
          <p className="desktop-only"><strong>{t('r.pickSlot')}</strong></p>
          <button type="button" className="choice-card picked"><Check size={14} /> {t('r.opt1')}</button>
          <button type="button" className="choice-card"><i className="radio" /> <span className="mobile-only">{t('r.opt2')}</span><span className="desktop-only">{t('r.opt2Desk')}</span></button>
          <button type="button" className="choice-card"><i className="radio" /> {t('r.opt3')}</button>
          <div className="meter mobile-only"><span style={{ width: '73%' }} /></div>
          <p className="ok mobile-only">{t('r.part')}</p>
        </article>
        <article className="card desktop-only lock-card">
          <span className="chip dark-chip"><Lock size={14} /> {t('r.finalVote')}</span>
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
    ['r.n4b', 'r.role1', 'Admin'],
    ['r.n1b', 'r.role2', 'r.editor'],
    ['r.n2b', 'r.role3', 'r.office'],
    ['r.n3b', 'r.role4', 'r.student'],
  ]
  return (
    <section className="board">
      <Head title={t('r.memDesk')} sub={t('r.memDeskSub')} right={<button type="button" className="button">{t('r.genCode')}</button>} />
      <img className="meet-photo member-photo" src="/photos/afrique/etudiants-revision_banner.webp" alt="" />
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
    <section className="board fb-board">
      <Head title={t('r.fbTitle')} sub={t('r.fbDeskSub')} />
      <div className="bento2">
        <article className="card fb-form">
          <strong className="mobile-only">{t('r.fbKind')}</strong>
          <strong className="desktop-only">{t('r.fbKindDesk')}</strong>
          <div className="theme-row"><span className="chip warm">{t('r.problem')}</span><span className="chip">{t('r.idea')}</span><span className="chip">{t('r.question')}</span></div>
          <strong className="mobile-only">{t('r.fbWrite')}</strong>
          <strong className="desktop-only">{t('r.fbWriteDesk')}</strong>
          <textarea defaultValue={t('r.fbSample')} />
          <p className="quiet attach-bar mobile-only">{t('r.attach')}</p>
          <p className="quiet attach-bar desktop-only">{t('r.attachDesk')}</p>
          <div className="bar anon-card"><span><strong>{t('r.anon')}</strong><small className="quiet mobile-only">{t('r.anonHint')}</small><small className="quiet desktop-only">{t('r.anonHintDesk')}</small></span><span className="switch" aria-checked="true"><i /></span></div>
          <p className="warn-bar">{t('r.sendLater')}</p>
          <div className="actions fb-actions mobile-only"><button type="button" className="button">{t('r.send')}</button><button type="button" className="button ghost">{t('r.cancel')}</button></div>
          <div className="actions fb-actions desk-order desktop-only"><button type="button" className="button ghost">{t('r.cancel')}</button><button type="button" className="button">{t('r.send')}</button></div>
        </article>
        <article className="card desktop-only">
          <span className="chip ok"><Check size={14} /> {t('r.confirmChip')}</span>
          <div className="thanks-mascot"><Mascot size={48} /></div>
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
      <div className="format-grid desktop-only">
        {[
          ['r.share1', 'r.sub1', 'r.sub1d', true],
          ['r.share2', 'r.sub2', 'r.sub2d', false],
          ['r.share3', 'r.sub3', 'r.sub3d', false],
          ['r.share4', 'r.sub4', 'r.sub4d', false],
        ].map(([share, title, lead, on]) => (
          <article key={title} className={`card format-card${on ? ' featured' : ''}`}>
            <span className={`chip${on ? ' hot-chip' : ''}`}>{t(share)}</span>
            <strong>{t(title)}</strong>
            <p className="quiet"><MathText text={t(lead)} /></p>
            <span className="accent">{t('r.launchMix')} <ArrowRight size={14} /></span>
          </article>
        ))}
      </div>
      <article className="card desktop-only">
        <h2>{t('r.allTypes')}</h2>
        <div className="type-legend">
          {['r.type1', 'r.type2', 'r.type3', 'r.type4', 'r.type5', 'r.type6', 'r.type7'].map((key) => (
            <p key={key}><strong className="accent">{t(key)}</strong> <span className="quiet">{t(`${key}d`)}</span></p>
          ))}
        </div>
      </article>
      <article className="jhero mobile-only">
        <span className="chip hot-chip">{t('r.mixedExam')}</span>
        <h2>{t('r.mixShare')}</h2>
        <p><MathText text={t('r.mixLead')} /></p>
      </article>
      <p className="mobile-only"><strong>{t('r.pickTrain')}</strong></p>
      <div className="bento2 mobile-only">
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
    <section className="board short-board">
      <Head title={t('r.shortDesk')} sub={t('r.shortDeskSub')} right={<span>{t('r.reportQ')}</span>} />
      <article className="card desktop-only">
        <h2><MathText text={t('r.shortQ')} /></h2>
        <p>{t('r.yourAnswer')}</p>
        <p className="note short-answer">{t('r.shortA')}</p>
        <div className="ok-row"><strong><Check size={14} /> {t('r.model')}</strong><p><MathText text={t('r.shortCDesk')} /></p></div>
        <p>{t('r.rateDesk')}</p>
        <div className="conf-row">
          <button type="button" className="conf good"><Check size={14} /> <span>{t('r.juste1')}</span></button>
          <button type="button" className="conf mid"><Target size={14} /> <span>{t('r.half2')}</span></button>
          <button type="button" className="conf bad"><X size={14} /> <span>{t('r.faux3')}</span></button>
        </div>
        <p className="quiet">{t('r.shortKeys')}</p>
      </article>
      <div className="mobile-only short-mobile">
        <article className="card"><h2><MathText text={t('r.shortQ')} /></h2></article>
        <p>{t('r.yourAnswer')}</p>
        <p className="note">{t('r.shortA')}</p>
        <div className="ok-row"><strong><Check size={14} /> {t('r.model')}</strong><p><MathText text={t('r.shortC')} /></p></div>
        <p>{t('r.rateSelf')}</p>
        <div className="conf-row">
          <button type="button" className="conf good"><Check size={14} /> <span>{t('r.juste')}</span></button>
          <button type="button" className="conf mid"><Target size={14} /> <span>{t('r.half')}</span></button>
          <button type="button" className="conf bad"><X size={14} /> <span>{t('r.faux')}</span></button>
        </div>
        <p className="quiet">{t('r.shortNote')}</p>
      </div>
    </section>
  )
}

export function BoardMine() {
  const { t } = useI18n()
  const rows = [
    ['ok', 'r.mine1Chip', 'r.mine1When', 'r.mine1Title', 'r.mine1Body'],
    ['warm', 'r.mine2Chip', 'r.mine2When', 'r.mine2Title', 'r.mine2Body'],
    ['', 'r.mine3Chip', 'r.mine3When', 'r.mine3Title', 'r.mine3Body'],
  ]
  return (
    <section className="board mine-board">
      <Head title={t('r.mineTitle')} sub={t('r.mineDeskSub')} right={<a className="button" href="/feedback" onClick={go('/feedback')}>{t('r.giveOpinion')}</a>} />
      <p className="ok-row mobile-only"><Check size={16} /> <span><strong>{t('r.mineThanks')}</strong><br />{t('r.mineThanksBody')}</span></p>
      <p className="ok-row desktop-only">{t('r.mineDeskBanner')}</p>
      {rows.map(([tone, chip, when, title, body]) => (
        <article key={title} className="card mine-card">
          <div className="bar">
            <span className={`chip ${tone}`}>
              {tone === 'ok' ? <Check size={12} /> : null}
              {tone === 'warm' ? <Clock size={12} /> : null}
              {tone === '' ? <Circle size={12} /> : null}
              {t(chip)}
            </span>
            <span className="quiet">{t(when)}</span>
          </div>
          <strong>{t(title)}</strong>
          <p className="quiet">{t(body)}</p>
        </article>
      ))}
    </section>
  )
}

export function BoardVoteResults() {
  const { t } = useI18n()
  const rows = [
    ['r.res1', 'r.res1d', 'r.res1m', 56, ''],
    ['r.res2', 'r.res2d', 'r.res2m', 30, 'ink'],
    ['r.res3', 'r.res3d', 'r.res3m', 14, 'grey'],
  ]
  return (
    <section className="board vote-desk">
      <Head title={t('r.resultsDesk')} sub={t('r.resultsDeskSub')} right={<button type="button" className="button">{t('r.publishAgenda')}</button>} />
      {rows.map(([title, desk, meta, pct, tone]) => (
        <article key={title} className="card vote-result">
          <div className="bar"><strong className="mobile-only">{t(title)}</strong><strong className="desktop-only">{t(desk)}</strong><span className={`desktop-only${tone ? '' : ' accent'}`}>{t(meta)}</span></div>
          <p className={`mobile-only ${tone ? 'quiet' : 'accent'}`}>{t(meta)}</p>
          <div className={`meter${tone ? ` ${tone}` : ''}`}><span style={{ width: `${pct}%` }} /></div>
        </article>
      ))}
      <button type="button" className="button dark block mobile-only">{t('r.addAgenda')}</button>
    </section>
  )
}

export function BoardCalc() {
  const { t } = useI18n()
  return (
    <section className="board">
      <Head title={t('r.calcDesk')} sub={t('r.calcDeskSub')} right={<span><Flag size={14} /> {t('r.reportQ')}</span>} />
      <div className="bento2">
        <div className="mobile-only calc-mobile">
          <article className="card">
            <h2>{t('r.calcQ')}</h2>
            <p className="note accent"><MathText text={t('r.calcF')} /></p>
            <p className="quiet">{t('r.tol')}</p>
          </article>
          <p>{t('r.numAnswer')}</p>
          <input className="calc-input" defaultValue="64 %" />
          <article className="card due-tile"><strong>{t('r.step1')}</strong><p><MathText text={t('r.step1b')} /></p></article>
          <button type="button" className="button ghost block">{t('r.see2')}</button>
          <button type="button" className="button block">{t('r.checkCalc')}</button>
        </div>
        <article className="card desktop-only">
          <h2>{t('r.calcQDesk')}</h2>
          <p className="note accent"><MathText text={t('r.calcFDesk')} /></p>
          <p className="quiet">{t('r.calcData')}</p>
          <p>{t('r.enterResult')}</p>
          <input className="calc-input" defaultValue="64,0 %" />
          <div className="ok-row"><strong><Check size={14} /> {t('r.calcOk')}</strong><p>{t('r.calcOkBody')}</p></div>
          <button type="button" className="button">{t('r.nextQCalc')}<ArrowRight size={16} /></button>
        </article>
        <article className="card desktop-only">
          <h2>{t('r.helps')}</h2>
          <p>{t('r.helpLead')}</p>
          <div className="note"><strong><Lightbulb size={14} /> {t('r.stepOpen')}</strong><p><MathText text={t('r.stepOpenB')} /></p></div>
          <button type="button" className="button ghost">{t('r.see2')}</button>
        </article>
      </div>
    </section>
  )
}
