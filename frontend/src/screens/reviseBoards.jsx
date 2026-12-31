import { ArrowLeft, ArrowRight, Check, CircleHelp, X } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n.js'
import { Mascot } from '../mascot.jsx'
import { go } from '../ui.jsx'
import { resolvedTheme } from '../theme.js'
import { examBadge, examDateLabel } from '../format.js'
import { MathText } from './Math.jsx'

function DeskHead({ title, sub, right }) {
  return (
    <header className="desk-head">
      <div>
        <h1>{title}</h1>
        {sub ? <p className="quiet">{sub}</p> : null}
      </div>
      <div className="desk-actions">{right}</div>
    </header>
  )
}

function Bar({ label, pct, tone }) {
  return (
    <div className="subj">
      <div className="bar"><span>{label}</span><strong className={tone === 'hi' ? 'pct-hi' : tone === 'grey' ? 'pct-grey' : ''}>{pct}%</strong></div>
      <div className={`meter${tone === 'ink' ? ' ink' : ''}${tone === 'grey' ? ' grey' : ''}`}><span style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

export function BoardHome() {
  const { t } = useI18n()
  if (resolvedTheme() === 'dark') {
    return (
      <section className="board home-board">
        <div className="mobile-only">
          <article className="card dark-card">
            <div className="jrow">
              <strong className="jnum">{examBadge(t)}</strong>
              <div><p>{t('d.session')}</p><p className="quiet">{t('d.dueToday')}</p></div>
            </div>
            <div className="meter meter-end"><span /></div>
          </article>
          <article className="card dark-card">
            <strong>{t('b.due')}</strong>
            <p className="quiet">{t('b.dueSplitDesk')}</p>
            <a className="button block" href="/revise" onClick={go('/revise')}>{t('d.start')}</a>
          </article>
          <article className="card dark-card">
            <strong>{t('d.agenda')}</strong>
            <p>{t('d.a1')}</p>
            <p className="quiet">{t('d.a2')}</p>
          </article>
        </div>
        <div className="desktop-only dark-home">
          <header className="desk-head"><div><h1>{t('d.deskHello')}</h1><p className="quiet">{t('d.deskSub')}</p></div><a className="button" href="/revise" onClick={go('/revise')}>{t('d.revise24')}</a></header>
          <div className="bento3">
            <article className="card dark-card jhero">
              <div className="jrow"><strong className="jnum">{examBadge(t)}</strong><p>{examDateLabel(t)}</p></div>
              <div className="meter"><span style={{ width: '72%' }} /></div>
            </article>
            <article className="card dark-card"><div className="ring" style={{ '--p': 72 }}><span>72%<small>{t('d.ringMin')}</small></span></div></article>
            <article className="card dark-card hot"><strong>{t('d.cards24')}</strong><a className="button" href="/revise" onClick={go('/revise')}>{t('d.go')}<ArrowRight size={16} /></a></article>
          </div>
          <div className="bento2">
            <div className="dark-agenda-col">
              <h2>{t('d.agendaTitle')}</h2>
              <p className="quiet">{t('d.agendaDay')}</p>
              {[
                ['d.t1', 'd.s1', 'd.s1d', 'd.done', 'ok'],
                ['d.t2', 'd.s2', 'd.s2d', 'd.doing', 'warm'],
                ['d.t3', 'd.s3', 'd.s3d', 'd.soon', ''],
                ['d.t4', 'd.s4', 'd.s4d', 'd.soon', ''],
              ].map(([time, title, detail, badge, tone]) => (
                <article key={time} className="card dark-card dark-agenda">
                  <div className="bar"><span className="accent">{t(time)}</span><span className={`chip ${tone}`}>{t(badge)}</span></div>
                  <strong>{t(title)}</strong>
                  <p className="quiet">{t(detail)}</p>
                </article>
              ))}
            </div>
            <div>
              <article className="card dark-card">
                <h2>{t('d.mastery')}</h2>
                <p className="quiet">{t('d.masteryGoal')}</p>
                <Bar label={t('d.m1')} pct={74} tone="hi" />
                <Bar label={t('d.m2')} pct={68} tone="hi" />
                <Bar label={t('d.m3')} pct={62} tone="hi" />
                <Bar label={t('d.m4')} pct={55} tone="grey" />
              </article>
              <article className="card dark-card">
                <h2>{t('d.promo')}</h2>
                <div className="bar"><div><strong>{t('d.poll')}</strong><p className="quiet">{t('d.pollMeta')}</p></div><a className="button" href="/votes" onClick={go('/votes')}>{t('d.vote')}</a></div>
                <div className="bar"><div><strong>{t('d.err6')}</strong><p className="quiet">{t('d.errMeta')}</p></div><a className="button ghost" href="/revise/errors" onClick={go('/revise/errors')}>{t('b.open')}</a></div>
              </article>
            </div>
          </div>
        </div>
      </section>
    )
  }
  return (
    <section className="board home-board">
      <div className="mobile-only">
        <article className="jhero">
          <div className="bar"><small>{t('b.session')}</small><small>{examDateLabel(t)}</small></div>
          <div className="jrow">
            <strong className="jnum">{examBadge(t)}</strong>
            <div><p>{t('b.daysBefore')}</p><small>{t('b.priority')}</small></div>
          </div>
          <div className="meter"><span style={{ width: '78%' }} /></div>
        </article>
        <div className="home-pair">
          <article className="card goal-tile">
            <p>{t('b.goal')}</p>
            <div className="ring" style={{ '--p': 72 }}><span>72%<small>{t('b.goalMin')}</small></span></div>
          </article>
          <article className="card due-tile">
            <p className="accent">{t('b.due')}</p>
            <p className="big">24</p>
            <p className="quiet">{t('b.streak')}</p>
            <a className="button" href="/revise" onClick={go('/revise')}>{t('b.revise')}<ArrowRight size={16} /></a>
          </article>
        </div>
        <div className="section-head">
          <h2>{t('b.today')}</h2>
          <a className="accent" href="/agenda" onClick={go('/agenda')}>{t('b.seeAgenda')}<ArrowRight size={14} /></a>
        </div>
        {[
          ['10:00', 'b.ev1t', 'b.ev1d', 'b.officiel', 'orange', 'ev-first chip-under'],
          ['13:00', 'b.ev2t', 'b.ev2d', 'b.etabli', 'ink', 'chip-under'],
          ['16:30', 'b.ev3t', 'b.ev3d', 'b.overlap', 'orange', 'chip-under'],
        ].map(([time, title, detail, badge, tone, extra]) => (
          <article key={time} className={`agenda-row${extra ? ` ${extra}` : ''}`}>
            <i className={`vbar ${tone}`} />
            <time>{time}</time>
            <div>
              <strong>{t(title)}</strong>
              {extra.includes('chip-under') ? (
                <div className="agenda-meta"><p className="quiet">{t(detail)}</p><span className={`chip${badge === 'b.overlap' ? ' warm' : ''}`}>{t(badge)}</span></div>
              ) : <p className="quiet">{t(detail)}</p>}
            </div>
            {extra.includes('chip-under') ? null : <span className={`chip${badge === 'b.overlap' ? ' warm' : ''}`}>{t(badge)}</span>}
          </article>
        ))}
        <article className="card errors-row">
          <div><strong>{t('b.errorsCard')}</strong><p className="quiet">{t('b.errorsHint')}</p></div>
          <a className="button" href="/revise/errors" onClick={go('/revise/errors')}>{t('b.open')}</a>
        </article>
      </div>
      <div className="desktop-only">
        <DeskHead
          title={t('b.deskHello')}
          sub={t('b.deskDate')}
          right={(
            <>
              <span className="desk-mascot"><Mascot state="idle" size={34} /></span>
              <input className="search" defaultValue="" placeholder={t('b.search')} />
              <a className="button" href="/announce" onClick={go('/announce')}>{t('b.newSession')}</a>
            </>
          )}
        />
        <div className="bento3">
          <article className="jhero">
            <span className="jhero-kicker">{t('b.sessionChip')}</span>
            <div className="jrow">
              <strong className="jnum">{examBadge(t)}</strong>
              <div><p>{examDateLabel(t)}</p><small>{t('b.masteryGoal')}</small></div>
            </div>
            <div className="meter"><span style={{ width: '80%' }} /></div>
          </article>
          <article className="card goal-tile">
            <p>{t('b.dailyLong')}</p>
            <div className="ring" style={{ '--p': 72 }}><span>72%<small>{t('b.goalMinLong')}</small></span></div>
            <p>{t('b.streakLong')}</p>
          </article>
          <article className="card due-tile">
            <p className="accent">{t('b.due')}</p>
            <p className="big">{t('b.cards24')}</p>
            <p className="quiet">{t('b.dueSplitDesk')}</p>
            <a className="button" href="/revise" onClick={go('/revise')}>{t('b.startReviews')}<ArrowRight size={16} /></a>
          </article>
        </div>
        <div className="bento2">
          <article className="card">
            <div className="section-head"><h2>{t('b.timeline')}</h2><span className="chip">{t('b.tueChip')}</span></div>
            {[
              ['10:00', 'b.ev1t', 'b.ev1d', 'b.officiel', 'orange'],
              ['13:00', 'b.ev2t', 'b.ev2d', 'b.etabli', 'ink'],
              ['16:30', 'b.ev3t', 'b.ev3dDesk', 'b.overlap', 'orange'],
            ].map(([time, title, detail, badge, tone]) => (
              <article key={time} className="agenda-row">
                <i className={`vbar ${tone}`} />
                <time>{time}</time>
                <div><strong>{t(title)}</strong><p className="quiet">{t(detail)}</p></div>
                <span className={`chip${badge === 'b.overlap' ? ' warm' : ''}`}>{t(badge)}</span>
              </article>
            ))}
          </article>
          <article className="card">
            <h2>{t('b.masteryTitle')}</h2>
            <Bar label={t('b.m1')} pct={85} tone="hi" />
            <Bar label={t('b.m2')} pct={64} tone="ink" />
            <Bar label={t('b.m3')} pct={58} tone="grey" />
            <Bar label={t('b.m4')} pct={72} tone="ink" />
            <Bar label={t('b.m5')} pct={78} tone="hi" />
          </article>
        </div>
        <div className="bento3">
          <article className="card">
            <h2>{t('b.errorsTitle')}</h2>
            <p className="accent big">{t('b.errorsActive')}</p>
            <p className="quiet">{t('b.errorsDesk')}</p>
            <a className="button" href="/revise/errors" onClick={go('/revise/errors')}>{t('b.fixErrors')}<ArrowRight size={16} /></a>
          </article>
          <article className="card due-tile">
            <span className="chip">{t('b.voteChip')}</span>
            <h2>{t('b.voteTitle')}</h2>
            <p className="quiet">{t('b.voteMeta')}</p>
            <div className="meter"><span style={{ width: '73%' }} /></div>
            <a className="button dark" href="/votes" onClick={go('/votes')}>{t('b.voteNow')}</a>
          </article>
          <article className="card qcm-home">
            <Mascot size={56} />
            <h2>{t('b.qcmTitle')}</h2>
            <p className="quiet">{t('b.qcmLead')}</p>
            <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('b.launch10')}</a>
          </article>
        </div>
      </div>
    </section>
  )
}

export function BoardHub() {
  const { t } = useI18n()
  if (resolvedTheme() === 'dark') {
    return (
      <section className="board hub-board">
        <article className="card dark-card hot">
          <h2>{t('revise.dueCount', { n: '24' })}</h2>
          <p className="quiet">{t('d.hubSplit')}</p>
          <a className="button block" href="/revise/practice" onClick={go('/revise/practice')}>{t('d.hubCta')}<ArrowRight size={16} /></a>
        </article>
        <div className="hub-grid">
          <a className="card hub-card" href="/revise/practice" onClick={go('/revise/practice')}><span className="chip">{t('revise.subjectsChip')}</span><strong>{t('revise.delayedShort')}</strong></a>
          <a className="card hub-card" href="/revise/exam" onClick={go('/revise/exam')}><span className="chip">{t('revise.papersChip')}</span><strong>{t('revise.mocksTitle')}</strong></a>
          <a className="card hub-card" href="/revise/cards" onClick={go('/revise/cards')}><span className="chip">{t('revise.cardsChip')}</span><strong>{t('revise.cardsTitle')}</strong></a>
          <a className="card hub-card" href="/revise/errors" onClick={go('/revise/errors')}><span className="chip">{t('revise.errorsChip')}</span><strong>{t('revise.errorsTitle')}</strong></a>
        </div>
        <p className="quiet">{examBadge(t)} · {examDateLabel(t)}</p>
        <h2>{t('revise.subjectsTitle')}</h2>
        <Bar label={t('revise.sub1')} pct={85} tone="hi" />
        <Bar label={t('revise.sub2')} pct={64} tone="ink" />
        <Bar label={t('revise.sub3')} pct={72} tone="grey" />
      </section>
    )
  }
  const tiles = [
    ['/revise/practice', 'revise.subjectsChip', 'revise.delayedShort', 'revise.delayedLead', true],
    ['/revise/exam', 'revise.papersChip', 'revise.mocksTitle', 'revise.examLead', false],
    ['/revise/cards', 'revise.cardsChip', 'revise.cardsTitle', 'revise.cardsLead', false],
    ['/revise/errors', 'revise.errorsChip', 'revise.errorsTitle', 'revise.errorsLead', false],
  ]
  const deskTiles = [
    ['/revise/practice', 'revise.subjectsChip', 'b.qcmDesk', 'b.qcmDeskLead', true],
    ['/revise/exam', 'revise.papersChip', 'revise.mocksTitle', 'b.examDeskLead', false],
    ['/revise/cards', 'revise.cardsChip', 'revise.cardsTitle', 'b.cardsDeskLead', false],
    ['/revise/errors', 'revise.errorsChip', 'revise.errorsTitle', 'b.errorsDeskLead', false],
  ]
  return (
    <section className="board hub-board">
      <div className="mobile-only">
        <article className="jhero hub-hero">
          <div>
            <span className="chip">{t('revise.dueKicker')}</span>
            <h2>{t('revise.dueCount', { n: '24' })}</h2>
            <p>{t('revise.dueSplit')}</p>
            <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('revise.launchDay')}</a>
          </div>
          <Mascot size={72} />
        </article>
        <div className="hub-grid">
          {tiles.map(([href, chip, title, lead, on]) => (
            <a key={href} className={`card hub-card${on ? ' featured' : ''}`} href={href} onClick={go(href)}>
              <span className="chip">{t(chip)}</span><strong>{t(title)}</strong><span className="quiet">{t(lead)}</span>
            </a>
          ))}
        </div>
        <h2>{t('revise.subjectsTitle')}</h2>
        <article className="card"><Bar label={t('revise.sub1')} pct={85} tone="hi" /></article>
        <article className="card"><Bar label={t('revise.sub2')} pct={64} tone="ink" /></article>
        <article className="card"><Bar label={t('revise.sub3')} pct={72} tone="grey" /></article>
      </div>
      <div className="desktop-only">
        <DeskHead title={t('nav.revise')} sub={t('b.hubDeskSub')} right={<><span className="quiet help-chip"><CircleHelp size={14} /> {t('b.help')}</span><a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('b.revise24')}</a></>} />
        <div className="hub-top">
          <article className="jhero hub-hero">
            <div>
              <span className="chip">{t('revise.dueKicker')}</span>
              <h2>{t('b.dueToday')}</h2>
              <p>{t('b.dueSplitDeskHub')}</p>
              <a className="button" href="/revise/practice" onClick={go('/revise/practice')}>{t('b.startReviews')}<ArrowRight size={16} /></a>
            </div>
            <Mascot size={64} />
          </article>
          <article className="card streak-card">
            <h2>{t('b.streakCard')}</h2>
            <div className="ring" style={{ '--p': 72 }}><span>72%<small>{t('b.ringMin')}</small></span></div>
            <p><strong>{t('b.streakDays')}</strong></p>
            <p className="ok">{t('b.files5')}</p>
            <p className="quiet">{t('b.howPlanned')}</p>
          </article>
        </div>
        <div className="hub-grid four">
          {deskTiles.map(([href, chip, title, lead, on]) => (
            <a key={title} className={`card hub-card${on ? ' featured' : ''}`} href={href} onClick={go(href)}>
              <span className="chip">{t(chip)}</span><strong>{t(title)}</strong><span className="quiet">{t(lead)}</span>
            </a>
          ))}
        </div>
        <article className="card">
          <h2>{t('b.progressTitle')}</h2>
          <Bar label={t('b.p1')} pct={85} tone="hi" />
          <Bar label={t('b.p2')} pct={64} tone="ink" />
          <Bar label={t('b.p3')} pct={72} tone="ink" />
          <Bar label={t('b.p4')} pct={58} tone="grey" />
          <Bar label={t('b.p5')} pct={78} tone="hi" />
        </article>
      </div>
    </section>
  )
}

export function BoardCards() {
  const { t } = useI18n()
  return (
    <section className="board session-board">
      <div className="mobile-only">
        <div className="meter"><span style={{ width: '30%' }} /></div>
        <p className="report-line">{t('b.report')}</p>
        <article className="card flash">
          <span className="chip warm">{t('b.snmpChip')}</span>
          <p className="caps">{t('b.questionCaps')}</p>
          <h2>{t('b.flashQ')}</h2>
          <hr />
          <span className="chip ok">{t('b.revealed')}</span>
          <p>{t('b.flashA')}</p>
          <div className="note"><strong>{t('b.analogy')}</strong><p>{t('b.trapLine')}</p><p>{t('b.informLine')}</p></div>
        </article>
        <p className="center quiet">{t('b.rate')}</p>
        <div className="conf-row">
          <button type="button" className="conf bad"><strong>{t('b.weak')}</strong><span>{t('b.min10')}</span></button>
          <button type="button" className="conf mid"><strong>{t('b.mid')}</strong><span>{t('b.days2')}</span></button>
          <button type="button" className="conf good"><strong>{t('b.strong')}</strong><span>{t('b.days6')}</span></button>
        </div>
        <button type="button" className="button ghost block">{t('b.addComment')}</button>
      </div>
      <div className="desktop-only">
        <DeskHead title={t('b.cardsDeskTitle')} sub={t('b.cardsDeskSub')} right={<div className="stack-actions"><span className="quiet">{t('b.report')}</span><div className="stack-row"><span className="quiet help-chip"><CircleHelp size={14} /> {t('b.help')}</span><a className="button ghost" href="/revise" onClick={go('/revise')}><ArrowLeft size={16} />{t('b.quit')}</a></div></div>} />
        <div className="meter"><span style={{ width: '30%' }} /></div>
        <article className="card flash flash-desk">
          <span className="chip warm">{t('b.snmpChip')}</span>
          <h2>{t('b.flashQ')}</h2>
          <span className="chip ok"><Check size={14} /> {t('b.revealed')}</span>
          <p>{t('b.flashADesk')}</p>
          <div className="note"><strong>{t('b.analogyDesk')}</strong><p>{t('b.trapDesk')} {t('b.informDesk')}</p></div>
        </article>
        <div className="conf-row flash-desk">
          <button type="button" className="conf bad"><X size={14} />{t('b.weakDesk')}</button>
          <button type="button" className="conf mid">{t('b.midDesk')}</button>
          <button type="button" className="conf good"><Check size={14} />{t('b.strongDesk')}</button>
        </div>
        <input className="search block flash-desk" placeholder={t('b.commentDesk')} />
      </div>
    </section>
  )
}

function ReportSheet({ t }) {
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).get('signaler') === '1')
  if (!open) return null
  const desk = typeof window !== 'undefined' && window.matchMedia('(min-width: 960px)').matches
  return createPortal(
    <div className="report-scrim">
      <div className="report-sheet">
        <i className="report-handle" />
        <h2>{t('b.reportTitle')}</h2>
        <p className="quiet">{desk ? t('b.reportLeadDesk') : t('b.reportLead')}</p>
        <p className="chip warm">{desk ? t('b.reportJoinedDesk') : t('b.reportJoined')}</p>
        <button type="button" className="choice-card picked"><i className="radio on" /> {t('b.reportWrong')}</button>
        <button type="button" className="choice-card"><i className="radio" /> {t('b.reportUnclear')}</button>
        <button type="button" className="choice-card"><i className="radio" /> {t('b.reportOther')}</button>
        <label>{t('b.reportNote')}</label>
        <textarea defaultValue={desk ? t('b.reportSampleDesk') : t('b.reportSample')} />
        <p className="quiet">{desk ? t('b.reportLaterDesk') : t('b.reportLater')}</p>
        {desk ? (
          <div className="report-actions">
            <button type="button" className="button ghost" onClick={() => setOpen(false)}>{t('r.cancel')}</button>
            <button type="button" className="button">{t('b.reportSend')}</button>
          </div>
        ) : (
          <>
            <button type="button" className="button block">{t('b.reportSend')}</button>
            <button type="button" className="button ghost block" onClick={() => setOpen(false)}>{t('r.cancel')}</button>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function BoardQcm() {
  const { t } = useI18n()
  if (resolvedTheme() === 'dark') {
    return (
      <section className="board session-board">
        <article className="card dark-card"><h2>{t('d.qcmQ')}</h2></article>
        <button type="button" className="choice-card picked">{t('d.a')}</button>
        <button type="button" className="choice-card">{t('d.b')}</button>
        <button type="button" className="choice-card">{t('d.c')}</button>
        <button type="button" className="choice-card">{t('d.d')}</button>
        <button type="button" className="button block">{t('d.validate')}</button>
        <ReportSheet t={t} />
      </section>
    )
  }
  const opts = [
    ['b.optA', 'bad'],
    ['b.optB', 'ok'],
    ['b.optC', ''],
    ['b.optD', ''],
  ]
  return (
    <section className="board session-board qcm-board">
      <div className="mobile-only">
        <div className="meter"><span style={{ width: '20%' }} /></div>
        {new URLSearchParams(window.location.search).get('signaler') === '1' ? null : <p className="report-line">{t('b.report')}</p>}
        <article className="card">
          <span className="chip">{t('b.delayed')}</span>
          <h2>{new URLSearchParams(window.location.search).get('signaler') === '1' ? t('b.qcmBehind') : t('b.qcmQ')}</h2>
          {opts.map(([key, tone]) => (
            <div key={key} className={`choice-card ${tone}`}>
              <span>{t(key)}</span>
              {tone === 'bad' ? <X size={16} /> : null}
              {tone === 'ok' ? <Check size={16} /> : null}
            </div>
          ))}
          <p className="reveal-box">{t('b.revealBox')}</p>
        </article>
        <label>{t('b.commentLabel')}</label>
        <input placeholder={t('b.commentPh')} />
        <button type="button" className="button block">{t('b.nextQ')}<ArrowRight size={16} /></button>
        <p className="center quiet shuffle-line">{t('b.shuffle')}</p>
        <ReportSheet t={t} />
      </div>
      <div className="desktop-only">
        <DeskHead title={t('b.qcmDeskTitle')} sub={t('b.qcmDeskSub')} right={<><span className="help-chip"><CircleHelp size={14} /> {t('b.help')}</span><span>{t('b.report')}</span><span className="chip warm">{t('b.timer')}</span></>} />
        <div className="meter"><span style={{ width: '20%' }} /></div>
        <div className="qcm-split">
          <article className="card">
            <span className="chip">{t('b.delayed30')}</span>
            <h2>{t('b.qcmQ')}</h2>
            {opts.map(([key, tone]) => (
              <div key={key} className={`choice-card ${tone}`}>
                <span>{t(key)}</span>
                {tone === 'bad' ? <span><X size={14} /> {t('b.wrong')}</span> : null}
                {tone === 'ok' ? <span><Check size={14} /> {t('b.right')}</span> : null}
              </div>
            ))}
            <p className="reveal-box">{t('b.explain')}</p>
            <div className="end"><button type="button" className="button">{t('b.nextEnter')}<ArrowRight size={16} /></button></div>
          </article>
          <div>
            <article className="card">
              <h2>{t('b.noteTitle')}</h2>
              <textarea placeholder={t('b.notePh')} />
              <button type="button" className="button dark block">{t('b.saveNote')}</button>
            </article>
            <article className="card">
              <h2 className="nav-title">{t('b.quickNav')}</h2>
              <div className="q-grid">
                {Array.from({ length: 15 }, (_, i) => <span key={i} className={`q-dot${i < 3 ? ' done' : ''}${i === 3 ? ' now' : ''}`}>{i + 1}</span>)}
              </div>
              <p className="quiet keys-line">{t('b.keys')}</p>
            </article>
          </div>
        </div>
        <ReportSheet t={t} />
      </div>
    </section>
  )
}

export function BoardExam() {
  const { t } = useI18n()
  return (
    <section className="board session-board">
      <div className="mobile-only">
        <article className="card"><strong>{t('b.examPaper')}</strong><p className="quiet exam-bareme">{t('b.examBareme')}</p></article>
        <div className="ring-block"><div className="ring xl thin" style={{ '--p': 75 }}><span>25:00</span></div><small>{t('b.timeLeft')}</small></div>
        <div className="stat3">
          <article className="card"><strong>14 / 20</strong><span>{t('b.answered')}</span></article>
          <article className="card"><strong className="accent">4</strong><span>{t('b.skipped')}</span></article>
          <article className="card"><strong>2</strong><span>{t('b.marked')}</span></article>
        </div>
        <button type="button" className="button block">{t('b.pause')}</button>
        <button type="button" className="button ghost block">{t('b.finish')}</button>
      </div>
      <div className="desktop-only">
        <DeskHead title={t('b.examDeskTitle')} sub={t('b.examDeskSub')} right={<button type="button" className="button dark">{t('b.endExam')}</button>} />
        <article className="card center-card exam-card">
          <div className="ring-block"><div className="ring xl thin" style={{ '--p': 75 }}><span>25:00<small>{t('b.timeLeft')}</small></span></div></div>
          <div className="stat3">
            <article className="card"><strong>14 / 20</strong><span>{t('b.answeredLong')}</span></article>
            <article className="card"><strong className="accent">4</strong><span>{t('b.skippedLong')}</span></article>
            <article className="card"><strong>2</strong><span>{t('b.markedLong')}</span></article>
          </div>
          <div className="actions">
            <button type="button" className="button">{t('b.pauseP')}</button>
            <button type="button" className="button ghost">{t('b.resume15')}<ArrowRight size={16} /></button>
          </div>
        </article>
      </div>
    </section>
  )
}

export function BoardResults() {
  const { t } = useI18n()
  const rows = [['b.c1', '5/5', 100, 'hi'], ['b.c2', '4/5', 80, 'ink'], ['b.c3', '3/5', 60, 'grey'], ['b.c4', '5/5', 100, 'hi']]
  return (
    <section className="board session-board result-board">
      <div className="mobile-only">
        <article className="card result-card">
          <div className="ring" style={{ '--p': 85 }}><span>17/20<small>85%</small></span></div>
          <div>
            <strong>{t('b.solid')}</strong>
            <p>{t('b.duration')}</p>
            <p className="accent">{t('b.errorsAdded')}</p>
          </div>
          <Mascot size={78} />
        </article>
        <h2>{t('b.byChapterMobile')}</h2>
        {rows.map(([k, score, pct, tone]) => (
          <article key={k} className="card subj"><div className="bar"><span>{t(k)}</span><strong>{score}</strong></div><div className={`meter${tone === 'ink' ? ' ink' : ''}${tone === 'grey' ? ' grey' : ''}`}><span style={{ width: `${pct}%` }} /></div></article>
        ))}
        <button type="button" className="button block">{t('b.review3')}<ArrowRight size={16} /></button>
        <a className="button ghost block" href="/revise" onClick={go('/revise')}>{t('b.backHub')}</a>
      </div>
      <div className="desktop-only">
        <DeskHead title={t('b.resultsDeskTitle')} sub={t('b.resultsDeskSub')} right={<button type="button" className="button">{t('b.review3')}<ArrowRight size={16} /></button>} />
        <div className="bento2">
          <article className="card">
            <span className="chip ok"><Check size={14} /> {t('b.validated')}</span>
            <div className="result-hero">
              <div className="ring" style={{ '--p': 85 }}><span>17/20<small>85%</small></span></div>
              <div className="result-copy">
                <strong>{t('b.solidName')}</strong>
                <p>{t('b.duration')}</p>
                <p>{t('b.baremeApplied')}</p>
                <img className="result-photo" src="/photos/afrique/etudiant-etude_01.webp" alt="" />
              </div>
            </div>
          </article>
          <article className="card">
            <h2>{t('b.scoreChapter')}</h2>
            {rows.map(([k, score, pct, tone]) => (
              <div key={k} className="subj"><div className="bar"><span>{t(k)}</span><strong>{score}</strong></div><div className={`meter${tone === 'ink' ? ' ink' : ''}${tone === 'grey' ? ' grey' : ''}`}><span style={{ width: `${pct}%` }} /></div></div>
            ))}
          </article>
        </div>
        <article className="card due-tile">
          <h2>{t('b.nextStep')}</h2>
          <p>{t('b.nextStepBody')}</p>
          <div className="actions">
            <button type="button" className="button">{t('b.fix3')}</button>
            <a className="button ghost" href="/revise" onClick={go('/revise')}><ArrowLeft size={16} />{t('b.backHub')}</a>
          </div>
        </article>
      </div>
    </section>
  )
}

export function BoardMastery() {
  const { t } = useI18n()
  const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
  return (
    <section className="board mastery-board">
      <div className="mobile-only">
        <article className="card due-tile">
          <strong>{t('b.streak12')}</strong>
          <p className="accent record-line">{t('b.record')}</p>
          <div className="day-dots days">{days.map((d, i) => <span key={d + i} className={i < 5 ? 'on' : ''}>{d}</span>)}</div>
        </article>
        <article className="card">
          <div className="bar"><span>{t('b.weekTime')}</span><strong className="accent">{t('b.weekHours')}</strong></div>
          <div className="bars7">{[48, 72, 42, 92, 58, 34, 22].map((h, i) => <i key={i} className={i === 3 ? 'on' : ''} style={{ height: `${h}%` }} />)}</div>
          <div className="bars7 labels">{days.map((d, i) => <span key={d + i}>{d}</span>)}</div>
        </article>
        <h2>{t('b.level')}</h2>
        <Bar label={t('b.lv1')} pct={85} tone="hi" />
        <Bar label={t('b.lv2')} pct={78} tone="ink" />
        <Bar label={t('b.lv3')} pct={72} tone="ink" />
        <Bar label={t('b.lv4')} pct={64} tone="grey" />
        <Bar label={t('b.lv5')} pct={58} tone="grey" />
      </div>
      <div className="desktop-only">
        <DeskHead title={t('b.masteryDeskTitle')} sub={t('b.masteryDeskSub')} right={<span className="help-chip"><CircleHelp size={14} /> {t('b.help')}</span>} />
        <div className="bento2">
          <article className="card due-tile">
            <strong>{t('b.streak12')}</strong>
            <p className="accent">{t('b.recordDesk')}</p>
            <div className="day-dots days">{['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d, i) => <span key={d} className={i < 5 ? 'on' : ''}>{d}</span>)}</div>
          </article>
          <article className="card">
            <div className="bar"><span>{t('b.minutesWeek')}</span><strong className="accent">{t('b.weekHours')}</strong></div>
            <div className="bars7">{[34, 72, 30, 92, 52, 28, 16].map((h, i) => <i key={i} className={i === 3 ? 'on' : ''} style={{ height: `${h}%` }} />)}</div>
            <div className="bars7 labels">{['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d) => <span key={d}>{d}</span>)}</div>
          </article>
        </div>
        <article className="card">
          <h2>{t('b.masteryDetail')}</h2>
          <Bar label={t('b.md1')} pct={85} tone="hi" />
          <Bar label={t('b.md2')} pct={78} tone="ink" />
          <Bar label={t('b.md3')} pct={72} tone="ink" />
          <Bar label={t('b.md4')} pct={64} tone="grey" />
          <Bar label={t('b.md5')} pct={58} tone="grey" />
        </article>
      </div>
    </section>
  )
}

export function BoardLibrary() {
  const { t } = useI18n()
  const cards = [
    ['b.officiel', 'b.lib1t', 'b.lib1d', 'b.lib1dDesk'],
    ['b.etabli', 'b.lib2t', 'b.lib2d', 'b.lib2d'],
    ['b.notes', 'b.lib3t', 'b.lib3d', 'b.lib3dDesk'],
    ['b.officiel', 'b.lib4t', 'b.lib4d', 'b.lib4dDesk'],
  ]
  return (
    <section className="board">
      <div className="mobile-only lib-mobile">
        <div className="search-wrap"><input defaultValue={t('b.libQuery')} /><X size={16} /></div>
        <div className="theme-row"><span className="chip dark-chip">{t('b.all12')}</span><span className="chip warm">{t('b.chipAdmin')}</span><span className="chip">{t('b.chipPapers')}</span></div>
        {cards.map(([badge, title, mobile]) => (
          <article key={title} className="card"><span className="chip">{t(badge)}</span><strong>{t(title)}</strong><p className="quiet">{t(mobile)}</p></article>
        ))}
      </div>
      <div className="desktop-only lib-desk">
        <DeskHead title={t('b.libDeskTitle')} sub={t('b.libDeskSub')} />
        <div className="lib-row">
          <div className="search-wrap"><input defaultValue={t('b.libQuery')} /><X size={16} /></div>
          <span className="chip dark-chip">{t('b.all12')}</span><span className="chip warm">{t('b.chipAdmin')}</span><span className="chip">{t('b.chipPapers')}</span>
        </div>
        <div className="bento2">
          {cards.map(([badge, title, , desk]) => (
            <article key={title} className="card"><span className="chip">{t(badge)}</span><strong>{t(title)}</strong><p className="quiet">{t(desk)}</p></article>
          ))}
        </div>
        <article className="card lib-banner">
          <img src="/photos/afrique/bibliotheque_01.webp" alt="" />
          <div><h2>{t('b.libBanner')}</h2><p>{t('b.libBannerBody')}</p><button type="button" className="button">{t('b.downloadQ')}</button></div>
        </article>
      </div>
    </section>
  )
}

export function BoardErrors() {
  const { t } = useI18n()
  const rows = [
    ['b.chipAdmin', 'b.in2h', 'b.e1', 'b.e1desk', 'Port 80', 'Port 443 (TLS obligatoire)'],
    ['b.chipAdmin', 'b.tomorrow', 'b.e2', 'b.e2', 'Cache JWT infini', 'Impossible en SaaS pur (LDAP local requis)'],
    ['b.gramChip', 'b.in4h', 'b.e3', 'b.e3', 'FIRST(a) ∩ FIRST(b) = ∅ seul', 'Si ε ∈ FIRST(a), vérifier FIRST(b) ∩ FOLLOW(A) = ∅'],
  ]
  return (
    <section className="board errors-board">
      <div className="mobile-only">
        <div className="theme-row"><span className="chip dark-chip">{t('b.all6')}</span><span className="chip warm">{t('b.admin3')}</span><span className="chip">{t('b.gram3')}</span></div>
        {rows.map(([chip, when, title, , ans, corr]) => (
          <article key={title} className="card">
            <div className="bar"><span className="chip">{t(chip)}</span><span className="chip warm">{t(when)}</span></div>
            <strong>{t(title)}</strong>
            <p className="bad-row"><X size={14} /> {t('b.myAnswer')} <MathText text={ans} /></p>
            <p className="ok-row"><Check size={14} /> {t('b.correction')} <MathText text={corr} /></p>
          </article>
        ))}
        <button type="button" className="button block">{t('b.review6')}<ArrowRight size={16} /></button>
      </div>
      <div className="desktop-only">
        <DeskHead title={t('b.errDeskTitle')} sub={t('b.errDeskSub')} right={<><span className="help-chip"><CircleHelp size={14} /> {t('b.help')}</span><button type="button" className="button">{t('b.review6short')}<ArrowRight size={16} /></button></>} />
        {rows.map(([chip, when, , title, ans, corr]) => (
          <article key={title} className="card">
            <div className="bar"><span><span className="chip">{t(chip)}</span> <span className="chip warm">{t(when)}</span></span><button type="button" className="button ghost">{t('b.markKnown')}</button></div>
            <strong>{t(title)}</strong>
            <div className="err-pair">
              <p className="bad-row"><X size={14} /> {t('b.myAnswer')} <MathText text={ans} /></p>
              <p className="ok-row"><Check size={14} /> {t('b.correction')} <MathText text={corr.replace('\n', ' ')} /></p>
            </div>
          </article>
        ))}
        <div className="toast"><span>{t('b.toastErr')}</span><button type="button">{t('b.undo')}</button></div>
      </div>
    </section>
  )
}
