import { useState } from 'react'
import { api, logout } from '../api.js'
import { firstField, mergeServerErrors } from '../forms.js'
import { reasonText, setLanguage, useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { applyTheme, themeChoice } from '../theme.js'
import { Button, Field, InstallPanel, Notice, Ok, Photo } from '../ui.jsx'

export function Settings({ user, onUser }) {
  const { t, lang } = useI18n()
  const [error, setError] = useState(null)
  const [fields, setFields] = useState({})
  const [message, setMessage] = useState('')
  const [fullName, setFullName] = useState(user.fullName)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [theme, setTheme] = useState(themeChoice())

  async function saveProfile(event) {
    event.preventDefault()
    setError(null)
    if (!String(fullName).trim()) {
      const local = { name: 'required' }
      setFields(local)
      setError({ code: 'VALIDATION', data: { fields: ['fullName'], reasons: { fullName: 'required' } } })
      return
    }
    setFields({})
    try {
      const updated = await api('/api/me', { method: 'PATCH', body: { fullName, language: lang } })
      onUser(updated)
      setMessage(t('settings.saved'))
    } catch (caught) {
      setError(caught)
      setFields(mergeServerErrors({}, caught))
    }
  }

  async function saveLanguage(nextLang) {
    setLanguage(nextLang)
    setError(null)
    try {
      const updated = await api('/api/me', { method: 'PATCH', body: { language: nextLang } })
      onUser(updated)
      setMessage(t('settings.saved'))
    } catch (caught) {
      setError(caught)
    }
  }

  function saveTheme(choice) {
    setTheme(choice)
    applyTheme(choice)
  }

  async function savePassword(event) {
    event.preventDefault()
    setError(null)
    const local = {}
    if (!current) local.current = 'required'
    if (!next) local.next = 'required'
    else if (next.length < 12) local.next = 'password'
    if (Object.keys(local).length) {
      setFields(local)
      setError({ code: 'VALIDATION', data: { fields: Object.keys(local), reasons: local } })
      document.getElementById(firstField(local))?.focus()
      return
    }
    setFields({})
    try {
      await api('/api/me/password', { method: 'POST', body: { current, next } })
      setCurrent('')
      setNext('')
      setMessage(t('settings.saved'))
    } catch (caught) {
      setError(caught)
      setFields(mergeServerErrors({}, caught))
    }
  }

  async function saveEmail(event) {
    event.preventDefault()
    setError(null)
    const local = {}
    if (!String(email).trim() || !email.includes('@')) local['new-email'] = email.trim() ? 'email' : 'required'
    if (!password) local['email-password'] = 'required'
    if (Object.keys(local).length) {
      setFields(local)
      setError({ code: 'VALIDATION', data: { fields: Object.keys(local).map((id) => (id === 'new-email' ? 'email' : id === 'email-password' ? 'password' : id)), reasons: { email: local['new-email'], password: local['email-password'] } } })
      document.getElementById(firstField(local))?.focus()
      return
    }
    setFields({})
    try {
      await api('/api/me/email', { method: 'POST', body: { password, email } })
      setMessage(t('auth.sent'))
    } catch (caught) {
      setError(caught)
      setFields(mergeServerErrors({}, caught))
    }
  }

  async function enablePush() {
    setError(null)
    try {
      const config = await api('/api/push/config')
      const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null
      if (!config.publicKey || !registration) {
        setMessage(t('settings.pushMissing'))
        return
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeKey(config.publicKey),
      })
      const json = subscription.toJSON()
      await api('/api/push/subscriptions', {
        method: 'POST',
        body: {
          endpoint: json.endpoint,
          p256dh: json.keys.p256dh,
          authKey: json.keys.auth,
          device: navigator.userAgent.slice(0, 120),
        },
      })
      setMessage(t('settings.pushDone'))
    } catch (caught) {
      setError(caught.code ? caught : { code: 'ERREUR' })
    }
  }

  async function disablePush() {
    setError(null)
    try {
      const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null
      if (!registration) {
        setMessage(t('settings.pushMissing'))
        return
      }
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        await api('/api/push/subscriptions', { method: 'DELETE', body: { endpoint: subscription.endpoint } })
        await subscription.unsubscribe()
      }
      setMessage(t('settings.saved'))
    } catch (caught) {
      setError(caught.code ? caught : { code: 'ERREUR' })
    }
  }

  return (
    <section className="narrow rise">
      <h1>{t('settings.title')}</h1>
      <Notice error={error} fieldErrors={fields} />
      <Ok text={message} />
      <div className="actions session-bar">
        <Button
          type="button"
          variant="danger"
          onClick={async () => {
            try {
              await logout()
            } finally {
              onUser(null)
              navigate('/login')
            }
          }}
        >
          {t('nav.logout')}
        </Button>
      </div>
      <form onSubmit={saveProfile}>
        <Field id="name" label={t('settings.profile')} error={fields.name || fields.fullName ? reasonText(fields.name || fields.fullName) : ''}>
          <input id="name" value={fullName} onChange={(event) => { setFullName(event.target.value); setFields((row) => ({ ...row, name: undefined, fullName: undefined })) }} required />
        </Field>
        <Button type="submit">{t('common.save')}</Button>
      </form>
      <fieldset>
        <legend>{t('settings.language')}</legend>
        <label className="check"><input type="radio" name="lang" checked={lang === 'fr'} onChange={() => saveLanguage('fr')} /> {t('settings.french')}</label>
        <label className="check"><input type="radio" name="lang" checked={lang === 'en'} onChange={() => saveLanguage('en')} /> {t('settings.english')}</label>
      </fieldset>
      <fieldset>
        <legend>{t('settings.theme')}</legend>
        <label className="check"><input type="radio" name="theme" checked={theme === 'light'} onChange={() => saveTheme('light')} /> {t('settings.themeLight')}</label>
        <label className="check"><input type="radio" name="theme" checked={theme === 'dark'} onChange={() => saveTheme('dark')} /> {t('settings.themeDark')}</label>
        <label className="check"><input type="radio" name="theme" checked={theme === 'system'} onChange={() => saveTheme('system')} /> {t('settings.themeSystem')}</label>
      </fieldset>
      <form onSubmit={savePassword}>
        <h2>{t('settings.password')}</h2>
        <Field id="current" label={t('settings.current')} error={fields.current ? reasonText(fields.current) : ''}>
          <input id="current" type="password" autoComplete="current-password" value={current} onChange={(event) => { setCurrent(event.target.value); setFields((row) => ({ ...row, current: undefined })) }} required />
        </Field>
        <Field id="next" label={t('settings.next')} hint={t('auth.passwordHint')} error={fields.next || fields.password ? reasonText(fields.next || fields.password) : ''}>
          <input id="next" type="password" autoComplete="new-password" value={next} onChange={(event) => { setNext(event.target.value); setFields((row) => ({ ...row, next: undefined, password: undefined })) }} required />
        </Field>
        <Button type="submit">{t('common.save')}</Button>
      </form>
      <form onSubmit={saveEmail}>
        <h2>{t('settings.email')}</h2>
        <Field id="new-email" label={t('settings.newEmail')} error={fields['new-email'] || fields.email ? reasonText(fields['new-email'] || fields.email) : ''}>
          <input id="new-email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setFields((row) => ({ ...row, 'new-email': undefined, email: undefined })) }} required />
        </Field>
        <Field id="email-password" label={t('settings.current')} error={fields['email-password'] || fields.password ? reasonText(fields['email-password'] || fields.password) : ''}>
          <input id="email-password" type="password" value={password} onChange={(event) => { setPassword(event.target.value); setFields((row) => ({ ...row, 'email-password': undefined })) }} required />
        </Field>
        <Button type="submit">{t('common.save')}</Button>
      </form>
      <h2>{t('settings.push')}</h2>
      <p>{t('settings.ios')}</p>
      <p>{t('settings.android')}</p>
      <p>{t('settings.linux')}</p>
      <InstallPanel />
      <div className="actions">
        <Button type="button" onClick={enablePush}>{t('settings.pushOn')}</Button>
        <Button type="button" variant="ghost" onClick={disablePush}>{t('settings.pushOff')}</Button>
      </div>
    </section>
  )
}

export function Onboarding() {
  const { t } = useI18n()
  return (
    <section className="narrow rise">
      <h1>{t('onboarding.title')}</h1>
      <Photo name="homeRevise" caption={false} />
      <p className="lead">{t('onboarding.lead')}</p>
      <InstallPanel />
      <h2>{t('settings.push')}</h2>
      <p>{t('settings.ios')}</p>
      <p>{t('settings.android')}</p>
      <p>{t('settings.linux')}</p>
      <Button type="button" onClick={() => { localStorage.setItem('kam-seen', '1'); navigate('/home') }}>{t('onboarding.continue')}</Button>
    </section>
  )
}

export function Offline() {
  const { t } = useI18n()
  return (
    <section className="narrow rise">
      <h1>{t('app.name')}</h1>
      <p>{t('state.offline')}</p>
      <Button type="button" onClick={() => window.location.reload()}>{t('state.retry')}</Button>
    </section>
  )
}

function decodeKey(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const output = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index += 1) output[index] = raw.charCodeAt(index)
  return output
}
