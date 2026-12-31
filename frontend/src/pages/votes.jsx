import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { firstField } from '../forms.js'
import { formatWhen } from '../format.js'
import { kindText, reasonText, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Button, Empty, Field, Notice, Ok, Skeleton } from '../ui.jsx'

export function Votes({ user, zone }) {
  const { t } = useI18n()
  const [votes, setVotes] = useState(null)
  const [groups, setGroups] = useState([])
  const [error, setError] = useState(null)
  const [level, setLevel] = useState('group')
  const [groupId, setGroupId] = useState('')
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState('')
  const [hours, setHours] = useState(24)
  const [fields, setFields] = useState({})

  useEffect(() => {
    let live = true
    Promise.all([api('/api/votes'), api('/api/groups')])
      .then(([voteRows, groupRows]) => {
        if (!live) return
        setVotes(voteRows)
        setGroups(groupRows.filter((group) => group.status === 'validated' && group.chiefId === user.id))
      })
      .catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [user.id])

  async function launch(event) {
    event.preventDefault()
    setError(null)
    const lines = options.split('\n').map((line) => line.trim()).filter(Boolean)
    const local = {}
    if (level === 'group' && !groupId) local.vgroup = 'required'
    if (!String(question).trim()) local.question = 'required'
    if (lines.length < 2) local.options = 'tooShort'
    if (Object.keys(local).length) {
      setFields(local)
      setError({ code: 'VALIDATION', data: { fields: Object.keys(local), reasons: local } })
      document.getElementById(firstField(local))?.focus()
      return
    }
    setFields({})
    try {
      const created = await api('/api/votes', {
        method: 'POST',
        body: {
          level,
          groupId: level === 'group' ? Number(groupId) : null,
          topic: 'ordinary',
          question,
          options: lines,
          durationHours: Number(hours),
        },
      })
      navigate(`/votes/${created.id}`)
    } catch (caught) {
      setError(caught)
    }
  }

  if (!votes && !error) return <Skeleton />

  return (
    <section className="rise">
      <h1>{t('votes.title')}</h1>
      <Notice error={error} zone={zone} fieldErrors={fields} />
      {votes && votes.length === 0 ? <Empty text={t('votes.empty')} /> : (
        <ul className="cards">
          {(votes || []).map((vote) => (
            <li key={vote.id}>
              <a href={`/votes/${vote.id}`} onClick={(event) => open(event, `/votes/${vote.id}`)}>
                <strong>{vote.question}</strong>
                <span>{kindText(vote.status)}{vote.tied ? ` · ${t('votes.tied')}` : ''}</span>
                <span>{t('votes.deadline', { when: formatWhen(vote.deadline, zone) })}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <h2>{t('votes.launch')}</h2>
      <form onSubmit={launch} className="narrow">
        <fieldset>
          <legend className="sr-only">{t('votes.launch')}</legend>
          <label className="check">
            <input type="radio" name="level" checked={level === 'group'} onChange={() => setLevel('group')} />
            {t('votes.levelGroup')}
          </label>
          {user.admin ? (
            <label className="check">
              <input type="radio" name="level" checked={level === 'class'} onChange={() => setLevel('class')} />
              {t('votes.levelClass')}
            </label>
          ) : null}
        </fieldset>
        {level === 'group' ? (
          <Field id="vgroup" label={t('votes.group')} error={fields.vgroup ? reasonText(fields.vgroup) : ''}>
            <select id="vgroup" value={groupId} onChange={(event) => setGroupId(event.target.value)} required>
              <option value="">{t('votes.pickGroup')}</option>
              {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </Field>
        ) : null}
        <Field id="question" label={t('votes.question')} error={fields.question ? reasonText(fields.question) : ''}>
          <input id="question" value={question} onChange={(event) => { setQuestion(event.target.value); setFields((row) => ({ ...row, question: undefined })) }} required />
        </Field>
        <Field id="options" label={t('votes.options')} hint={t('votes.optionHint')} error={fields.options ? reasonText(fields.options) : ''}>
          <textarea id="options" value={options} onChange={(event) => { setOptions(event.target.value); setFields((row) => ({ ...row, options: undefined })) }} required />
        </Field>
        <Field id="hours" label={t('votes.duration')}>
          <input id="hours" type="number" value={hours} onChange={(event) => setHours(event.target.value)} required />
        </Field>
        <Button type="submit">{t('votes.launch')}</Button>
      </form>
    </section>
  )
}

export function VoteDetail({ id, zone }) {
  const { t } = useI18n()
  const [vote, setVote] = useState(null)
  const [names, setNames] = useState(new Map())
  const [choice, setChoice] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let live = true
    Promise.all([api(`/api/votes/${id}`), api('/api/class/students')])
      .then(([detail, students]) => {
        if (!live) return
        setVote(detail)
        setNames(new Map(students.map((student) => [student.id, student.fullName])))
        const options = Array.isArray(detail.options) ? detail.options : []
        setChoice('')
      })
      .catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [id])

  async function cast(event) {
    event.preventDefault()
    setError(null)
    try {
      await api(`/api/votes/${id}/ballots`, { method: 'POST', body: { option: choice } })
      setMessage(t('votes.castDone'))
      setVote(await api(`/api/votes/${id}`))
    } catch (caught) {
      setError(caught)
    }
  }

  if (!vote && !error) return <Skeleton />
  if (!vote) return <Notice error={error} zone={zone} />
  const options = Array.isArray(vote.options) ? vote.options : []
  const missing = vote.nonVoters || []

  return (
    <section className="narrow rise">
      <p className="eyebrow">{kindText(vote.purpose)} · {kindText(vote.status)}</p>
      <h1>{vote.question}</h1>
      <p>{t('votes.deadline', { when: formatWhen(vote.deadline, zone) })}</p>
      <Notice error={error} zone={zone} />
      <Ok text={message} />
      {vote.tied ? <p>{t('votes.tied')}</p> : null}
      {vote.resultOption ? <p>{t('votes.result', { option: vote.resultOption })}</p> : null}
      <ul className="plain">
        {(vote.counts || []).map((row) => (
          <li key={row.option}>{row.option} · {row.count}</li>
        ))}
      </ul>
      {vote.status === 'open' ? (
        <form onSubmit={cast}>
          <fieldset>
            <legend>{t('votes.cast')}</legend>
            {options.map((option) => (
              <label key={option} className="check">
                <input type="radio" name="option" value={option} checked={choice === option} onChange={() => setChoice(option)} />
                {option}
              </label>
            ))}
          </fieldset>
          <Button type="submit">{t('votes.cast')}</Button>
        </form>
      ) : (
        <section>
          <h2>{t('votes.nonVoters')}</h2>
          {missing.length === 0 ? <p>{t('votes.noneMissing')}</p> : (
            <ul>{missing.map((studentId) => <li key={studentId}>{names.get(studentId) || studentId}</li>)}</ul>
          )}
        </section>
      )}
    </section>
  )
}

function open(event, path) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  navigate(path)
}
