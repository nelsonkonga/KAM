import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useI18n } from '../i18n.js'
import { navigate, routeParts } from '../nav.js'
import { Button, Field, Notice, Ok, Photo } from '../ui.jsx'

function useChannels() {
  const [state, setState] = useState(null)
  useEffect(() => {
    let live = true
    api('/api/auth/channels')
      .then((row) => { if (live) setState(row) })
      .catch(() => {
        if (live) setState({ channels: { email: { available: false }, sms: { available: false, configured: false } } })
      })
    return () => { live = false }
  }, [])
  return state
}

function ChannelBanner({ data }) {
  const { t } = useI18n()
  if (!data?.channels) return null
  const email = data.channels.email || {}
  const sms = data.channels.sms || {}
  return (
    <ul className="channel-list" aria-live="polite">
      <li className={email.available ? 'ok' : 'warn'}>
        {email.available
          ? t('auth.channel.emailOn')
          : (email.configured ? t('auth.channel.emailDown') : t('auth.channel.emailOff'))}
      </li>
      <li className={sms.available ? 'ok' : 'warn'}>
        {sms.available ? t('auth.channel.smsOn') : (sms.configured ? t('auth.channel.smsDown') : t('auth.channel.smsOff'))}
      </li>
    </ul>
  )
}

export function Login({ onUser }) {
  const { t } = useI18n()
  const channels = useChannels()
  const [error, setError] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError(null)
    try {
      const user = await api('/api/auth/login', { method: 'POST', body: { email, password } })
      onUser(user)
      navigate('/home')
    } catch (caught) {
      setError(caught)
    }
  }

  return (
    <section className="narrow rise">
      <Photo name="landingStudy" />
      <h1>{t('auth.loginTitle')}</h1>
      <ChannelBanner data={channels} />
      <form onSubmit={submit}>
        <Field id="email" label={t('auth.email')}>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Field id="password" label={t('auth.password')}>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </Field>
        <Notice error={error} />
        <Button type="submit">{t('auth.submitLogin')}</Button>
      </form>
      <p className="links">
        <a href="/forgot" onClick={go('/forgot')}>{t('auth.forgot')}</a>
        <a href="/register" onClick={go('/register')}>{t('auth.noAccount')}</a>
      </p>
    </section>
  )
}

export function Register() {
  const { t } = useI18n()
  const { parts, query } = routeParts()
  const preset = (query.get('invite') || (parts[0] === 'join' ? parts[1] : '') || '').toUpperCase()
  const bootstrap = useChannels()
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [classLabel, setClassLabel] = useState('')
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    className: '',
    inviteCode: preset,
    matricule: '',
    phone: '',
    smsConsent: false,
  })

  useEffect(() => {
    if (!preset) return undefined
    let live = true
    api(`/api/auth/invite/${encodeURIComponent(preset)}`)
      .then((row) => { if (live) setClassLabel(row.className) })
      .catch((caught) => { if (live) setError(caught) })
    return () => { live = false }
  }, [preset])

  function set(key) {
    return (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError(null)
    try {
      const reply = await api('/api/auth/register', { method: 'POST', body: form })
      setResult(reply)
    } catch (caught) {
      setError(caught)
    }
  }

  const hasClass = bootstrap?.hasClass
  const joinOnly = hasClass || Boolean(form.inviteCode)

  return (
    <section className="narrow rise">
      <Photo name="landingMeet" />
      <h1>{t('auth.registerTitle')}</h1>
      <ChannelBanner data={bootstrap} />
      {classLabel ? <p className="hint">{t('auth.joinClass', { name: classLabel })}</p> : (
        <p className="hint">{joinOnly ? t('auth.inviteHint') : t('auth.createHint')}</p>
      )}
      <form onSubmit={submit}>
        <Field id="fullName" label={t('auth.fullName')}>
          <input id="fullName" value={form.fullName} onChange={set('fullName')} required />
        </Field>
        <Field id="matricule" label={t('auth.matricule')} hint={t('auth.matriculeHint')}>
          <input id="matricule" value={form.matricule} onChange={set('matricule')} required autoComplete="off" />
        </Field>
        <Field id="phone" label={t('auth.phone')} hint={t('auth.phoneHint')}>
          <input id="phone" type="tel" value={form.phone} onChange={set('phone')} required autoComplete="tel" />
        </Field>
        <Field id="email" label={t('auth.email')}>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        </Field>
        <Field id="password" label={t('auth.password')} hint={t('auth.passwordHint')}>
          <input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required />
        </Field>
        {bootstrap == null ? null : joinOnly ? (
          <Field id="inviteCode" label={t('auth.inviteCode')}>
            <input id="inviteCode" value={form.inviteCode} onChange={set('inviteCode')} required autoCapitalize="characters" />
          </Field>
        ) : (
          <Field id="className" label={t('auth.className')} hint={t('auth.classNameHint')}>
            <input id="className" value={form.className} onChange={set('className')} required />
          </Field>
        )}
        <label className="check">
          <input type="checkbox" checked={form.smsConsent} onChange={(event) => setForm((current) => ({ ...current, smsConsent: event.target.checked }))} />
          {t('auth.smsConsent')}
        </label>
        <Notice error={error} />
        {result ? (
          <div>
            <Ok text={result.emailSent ? t('auth.sent') : t('auth.noEmail')} />
            {result.createdClass && result.inviteCode ? (
              <p className="hint">{t('auth.shareInvite', { code: result.inviteCode, url: `${window.location.origin}/join/${result.inviteCode}` })}</p>
            ) : null}
          </div>
        ) : null}
        <Button type="submit">{t('auth.submitRegister')}</Button>
      </form>
      <p className="links"><a href="/login" onClick={go('/login')}>{t('auth.hasAccount')}</a></p>
    </section>
  )
}

export function Forgot() {
  const { t } = useI18n()
  const channels = useChannels()
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  const mailOk = channels?.channels?.email?.available === true

  async function submit(event) {
    event.preventDefault()
    setError(null)
    setDone(false)
    if (!mailOk) {
      setError({ code: 'MAIL_UNAVAILABLE' })
      return
    }
    try {
      await api('/api/auth/forgot-password', { method: 'POST', body: { email, password: '' } })
      setDone(true)
    } catch (caught) {
      setError(caught)
    }
  }

  return (
    <section className="narrow rise">
      <Photo name="inboxHero" />
      <h1>{t('auth.forgotTitle')}</h1>
      <ChannelBanner data={channels} />
      {mailOk ? <p>{t('auth.forgotHelp')}</p> : null}
      <form onSubmit={submit}>
        <Field id="email" label={t('auth.email')}>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Notice error={error} />
        <Ok text={done ? t('auth.sent') : ''} />
        <Button type="submit" disabled={!mailOk}>{t('auth.forgotSubmit')}</Button>
      </form>
    </section>
  )
}

export function TokenForm({ purpose }) {
  const { t } = useI18n()
  const params = new URLSearchParams(window.location.search)
  const [token, setToken] = useState(params.get('token') || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError(null)
    try {
      if (purpose === 'reset') {
        await api('/api/auth/reset-password', { method: 'POST', body: { token, password } })
        setDone(t('auth.sent'))
      } else if (params.get('purpose') === 'email') {
        await api('/api/auth/confirm-email', { method: 'POST', body: { token } })
        setDone(t('auth.emailChanged'))
      } else {
        await api('/api/auth/verify-email', { method: 'POST', body: { token } })
        setDone(t('auth.verified'))
      }
    } catch (caught) {
      setError(caught)
    }
  }

  return (
    <section className="narrow rise">
      <Photo name={purpose === 'reset' ? 'inboxHero' : 'landingStudy'} />
      <h1>{purpose === 'reset' ? t('auth.resetTitle') : t('auth.verifyTitle')}</h1>
      {purpose !== 'reset' ? <p>{t('auth.verifyHelp')}</p> : null}
      <form onSubmit={submit}>
        <Field id="token" label={t('auth.token')}>
          <input id="token" value={token} onChange={(event) => setToken(event.target.value)} required />
        </Field>
        {purpose === 'reset' ? (
          <Field id="password" label={t('auth.newPassword')} hint={t('auth.passwordHint')}>
            <input id="password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </Field>
        ) : null}
        <Notice error={error} />
        <Ok text={done} />
        <Button type="submit">{purpose === 'reset' ? t('auth.resetSubmit') : t('auth.verifySubmit')}</Button>
      </form>
    </section>
  )
}

function go(path) {
  return (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    navigate(path)
  }
}
