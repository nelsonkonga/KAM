import { useState } from 'react'
import { api } from '../api.js'
import { useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Button, Field, Notice, Ok, Photo } from '../ui.jsx'

export function Login({ onUser }) {
  const { t } = useI18n()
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
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', password: '', className: '' })

  function set(key) {
    return (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError(null)
    try {
      await api('/api/auth/register', { method: 'POST', body: form })
      setDone(true)
    } catch (caught) {
      setError(caught)
    }
  }

  return (
    <section className="narrow rise">
      <Photo name="landingMeet" />
      <h1>{t('auth.registerTitle')}</h1>
      <p className="hint">{t('auth.classHint')}</p>
      <form onSubmit={submit}>
        <Field id="fullName" label={t('auth.fullName')}>
          <input id="fullName" value={form.fullName} onChange={set('fullName')} required />
        </Field>
        <Field id="email" label={t('auth.email')}>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        </Field>
        <Field id="password" label={t('auth.password')} hint={t('auth.passwordHint')}>
          <input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required />
        </Field>
        <Field id="className" label={t('auth.className')}>
          <input id="className" value={form.className} onChange={set('className')} required />
        </Field>
        <Notice error={error} />
        <Ok text={done ? t('auth.sent') : ''} />
        <Button type="submit">{t('auth.submitRegister')}</Button>
      </form>
      <p className="links"><a href="/login" onClick={go('/login')}>{t('auth.hasAccount')}</a></p>
    </section>
  )
}

export function Forgot() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError(null)
    try {
      await api('/api/auth/forgot-password', { method: 'POST', body: { email, password: '' } })
      setDone(true)
    } catch (caught) {
      setError(caught)
    }
  }

  return (
    <section className="narrow rise">
      <Photo name="inboxHero" caption={false} />
      <h1>{t('auth.forgotTitle')}</h1>
      <p>{t('auth.forgotHelp')}</p>
      <form onSubmit={submit}>
        <Field id="email" label={t('auth.email')}>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Notice error={error} />
        <Ok text={done ? t('auth.sent') : ''} />
        <Button type="submit">{t('auth.forgotSubmit')}</Button>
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
      <Photo name={purpose === 'reset' ? 'inboxHero' : 'landingStudy'} caption={false} />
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
