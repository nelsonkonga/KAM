import { useMemo, useState } from 'react'
import { useI18n } from '../i18n.js'
import { MascotBubble } from '../mascot.jsx'
import { playSound } from '../sound.js'
import { Button, Field } from '../ui.jsx'

const SHORT = {
  prompt: 'exercise.short.prompt',
  answers: ['mib', 'management information base'],
  explain: 'exercise.short.explain',
}
const CALC = {
  prompt: 'exercise.calc.prompt',
  steps: ['exercise.calc.s1', 'exercise.calc.s2', 'exercise.calc.s3'],
  value: 62,
}
const TABLE = {
  prompt: 'exercise.table.prompt',
  rows: [
    ['SNMP traps', '162'],
    ['SNMP requêtes', '161'],
  ],
}
const PAPER = {
  prompt: 'exercise.paper.prompt',
  hint: 'exercise.paper.hint',
}

export function ExerciseHub() {
  const { t } = useI18n()
  const cards = [
    ['/revise/format', 'exercise.format.title', 'exercise.format.lead'],
    ['/revise/short', 'exercise.short.title', 'exercise.short.lead'],
    ['/revise/calc', 'exercise.calc.title', 'exercise.calc.lead'],
    ['/revise/table', 'exercise.table.title', 'exercise.table.lead'],
    ['/revise/paper', 'exercise.paper.title', 'exercise.paper.lead'],
    ['/revise/mixed', 'exercise.mixed.title', 'exercise.mixed.lead'],
  ]
  return (
    <div className="hub-grid stagger">
      {cards.map(([href, title, lead]) => (
        <a key={href} className="card hub-card" href={href}>{t(title)}<span className="quiet">{t(lead)}</span></a>
      ))}
    </div>
  )
}

export function FormatExam() {
  const { t } = useI18n()
  return (
    <section className="narrow rise">
      <h1>{t('exercise.format.title')}</h1>
      <p>{t('exercise.format.body')}</p>
      <ul className="plain">
        <li>{t('exercise.format.qcm')}</li>
        <li>{t('exercise.format.short')}</li>
        <li>{t('exercise.format.calc')}</li>
        <li>{t('exercise.format.paper')}</li>
      </ul>
    </section>
  )
}

export function ShortAnswer() {
  const { t } = useI18n()
  const [value, setValue] = useState('')
  const [result, setResult] = useState(null)
  function check(event) {
    event.preventDefault()
    const ok = SHORT.answers.includes(value.trim().toLowerCase())
    setResult(ok)
    playSound(ok ? 'ok' : 'bad')
  }
  return (
    <section className="narrow rise">
      <h1>{t('exercise.short.title')}</h1>
      <MascotBubble state={result == null ? 'think' : result ? 'happy' : 'sad'} kind={result == null ? 'think' : result ? 'correct' : 'wrong'} />
      <p>{t(SHORT.prompt)}</p>
      <form onSubmit={check}>
        <Field id="short" label={t('exercise.short.answer')}>
          <input id="short" value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <Button type="submit">{t('revise.submit')}</Button>
      </form>
      {result != null ? <p className={result ? 'ok' : 'notice'}>{result ? t('revise.correct') : t(SHORT.explain)}</p> : null}
    </section>
  )
}

export function GuidedCalc() {
  const { t } = useI18n()
  const [step, setStep] = useState(0)
  const [value, setValue] = useState('')
  const [done, setDone] = useState(false)
  return (
    <section className="narrow rise">
      <h1>{t('exercise.calc.title')}</h1>
      <p>{t(CALC.prompt)}</p>
      <p className="chip">{t('exercise.calc.step', { n: String(step + 1) })}</p>
      <p>{t(CALC.steps[step])}</p>
      {step < CALC.steps.length - 1 ? (
        <Button type="button" onClick={() => setStep((n) => n + 1)}>{t('tour.next')}</Button>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); const ok = Number(value) === CALC.value; setDone(ok); playSound(ok ? 'ok' : 'bad') }}>
          <Field id="calc" label={t('exercise.calc.answer')}>
            <input id="calc" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <Button type="submit">{t('revise.submit')}</Button>
        </form>
      )}
      {done ? <MascotBubble state="celebrate" kind="correct" /> : null}
    </section>
  )
}

export function GuidedTable() {
  const { t } = useI18n()
  const [vals, setVals] = useState(['', ''])
  const [ok, setOk] = useState(null)
  return (
    <section className="narrow rise">
      <h1>{t('exercise.table.title')}</h1>
      <p>{t(TABLE.prompt)}</p>
      <table>
        <tbody>
          {TABLE.rows.map((row, i) => (
            <tr key={row[0]}>
              <td>{row[0]}</td>
              <td>
                <input aria-label={row[0]} value={vals[i]} onChange={(e) => setVals((cur) => cur.map((v, j) => (j === i ? e.target.value : v)))} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button type="button" onClick={() => {
        const good = TABLE.rows.every((row, i) => vals[i].trim() === row[1])
        setOk(good)
        playSound(good ? 'ok' : 'bad')
      }}>{t('revise.submit')}</Button>
      {ok != null ? <p className={ok ? 'ok' : 'notice'}>{ok ? t('revise.correct') : t('revise.incorrect')}</p> : null}
    </section>
  )
}

export function PaperExercise() {
  const { t } = useI18n()
  const [note, setNote] = useState('')
  const [shown, setShown] = useState(false)
  return (
    <section className="narrow rise">
      <h1>{t('exercise.paper.title')}</h1>
      <img src="/photos/paper-copy.webp" alt={t('photo.paper')} width="900" height="560" loading="lazy" />
      <p>{t(PAPER.prompt)}</p>
      <p className="hint">{t(PAPER.hint)}</p>
      <Field id="paper-note" label={t('exercise.paper.note')}>
        <textarea id="paper-note" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Button type="button" onClick={() => setShown(true)}>{t('exercise.paper.reveal')}</Button>
      {shown ? <p>{t('exercise.paper.corrige')}</p> : null}
    </section>
  )
}

export function MixedMock() {
  const { t } = useI18n()
  const parts = useMemo(() => ['qcm', 'short', 'calc', 'paper'], [])
  const [i, setI] = useState(0)
  if (i >= parts.length) {
    return (
      <section className="narrow rise">
        <h1>{t('exercise.mixed.done')}</h1>
        <MascotBubble state="celebrate" kind="summary" />
      </section>
    )
  }
  return (
    <section className="narrow rise">
      <h1>{t('exercise.mixed.title')}</h1>
      <p>{t('exercise.mixed.progress', { n: String(i + 1), total: String(parts.length) })}</p>
      <p>{t(`exercise.mixed.${parts[i]}`)}</p>
      <Button type="button" onClick={() => setI((n) => n + 1)}>{t('revise.next')}</Button>
    </section>
  )
}
