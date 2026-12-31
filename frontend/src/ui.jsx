import { cloneElement, isValidElement, useEffect, useState } from 'react'
import {
  Check, Minus, AlertTriangle, Archive, Circle, Square,
} from 'lucide-react'
import { api } from './api.js'
import { formatWhen } from './format.js'
import { fieldErrorsFromApi, fieldKey } from './forms.js'
import { errorText, reasonText, useI18n } from './i18n.js'
import { installKind, installState, promptInstall, watchInstall } from './install.js'
import { navigate } from './nav.js'
import { PHOTOS } from './photos.js'
import { resolvedTheme } from './theme.js'

export function Button({ variant, children, className = '', ...props }) {
  const name = variant ? `button ${variant}` : 'button'
  return (
    <button className={`${name}${className ? ` ${className}` : ''}`} {...props}>
      {children}
    </button>
  )
}

export function Field({ id, label, hint, error, children }) {
  const hintId = hint ? `${id}-hint` : ''
  const errorId = error ? `${id}-error` : ''
  const described = [hintId, errorId].filter(Boolean).join(' ')
  const control = isValidElement(children)
    ? cloneElement(children, {
      id: children.props.id || id,
      'aria-invalid': error ? true : children.props['aria-invalid'],
      'aria-describedby': [children.props['aria-describedby'], described].filter(Boolean).join(' ') || undefined,
    })
    : children
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {control}
      {hint ? <p className="hint" id={hintId}>{hint}</p> : null}
      {error ? <p className="field-error" id={errorId} role="alert">{error}</p> : null}
    </div>
  )
}

export function Skeleton({ lines = 3 }) {
  const { t } = useI18n()
  return (
    <div className="skeleton" aria-busy="true">
      <span className="sr-only">{t('state.loading')}</span>
      {Array.from({ length: lines }, (_, index) => <span key={index} className="bone" />)}
    </div>
  )
}

export function Photo({ name = 'landingHero', photo: given, className = '', eager = false }) {
  const { t } = useI18n()
  const photo = given || PHOTOS[name] || PHOTOS.landingHero
  const [ready, setReady] = useState(false)
  return (
    <figure className={`photo ${className}${ready ? ' is-ready' : ''}`.trim()}>
      <img src={photo.src} srcSet={photo.srcSet} sizes={photo.sizes} alt={t(photo.alt)} width="1400" height="933" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" onLoad={() => setReady(true)} />
    </figure>
  )
}

export function BrandMark({ size = 40 }) {
  const dark = typeof document !== 'undefined' && resolvedTheme() === 'dark'
  return (
    <span className="brand-mark" aria-hidden="true">
      <img src={dark ? '/icons/kam-logo-dark.svg' : '/icons/kam-logo-light.svg'} alt="" width={size} height={size} />
    </span>
  )
}

export function Empty({ text, mascot }) {
  const { t } = useI18n()
  return (
    <div className="empty">
      {mascot || null}
      <p>{text || t('state.empty')}</p>
    </div>
  )
}

export function initials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function Status({ kind }) {
  const { t } = useI18n()
  return (
    <span className={`status status-${kind}`}>
      <Glyph kind={kind} />
      <span>{t(`status.${kind}`)}</span>
    </span>
  )
}

function Glyph({ kind }) {
  const Icon = {
    free: Minus,
    busy: Square,
    conflict: AlertTriangle,
    present: Check,
    absent: Minus,
    archived: Archive,
  }[kind] || Circle
  return <Icon size={14} aria-hidden="true" />
}

export function Notice({ error, zone, fieldErrors }) {
  const { t } = useI18n()
  if (!error && (!fieldErrors || !Object.keys(fieldErrors).length)) return null
  const conflicts = Array.isArray(error?.data?.conflicts) ? error.data.conflicts : []
  const fields = fieldErrors && Object.keys(fieldErrors).some((name) => fieldErrors[name]) ? fieldErrors : fieldErrorsFromApi(error)
  const names = Object.keys(fields).filter((name) => fields[name])
  const detail = error?.data?.detail
  return (
    <div className="notice" role="alert" id="form-errors" tabIndex={-1}>
      <p>{error ? errorText(error.code) : t('error.VALIDATION')}</p>
      {names.length > 0 ? (
        <ul className="error-list">
          {names.map((name) => (
            <li key={name}>
              <a href={`#${name}`}>{t(fieldKey(name))}</a>
              {': '}
              {reasonText(fields[name])}
            </li>
          ))}
        </ul>
      ) : null}
      {detail && names.length === 0 ? <p>{String(detail)}</p> : null}
      {conflicts.length > 0 ? (
        <ul className="plain">
          {conflicts.map((item, index) => (
            <li key={index} className="row-line">
              <Status kind="conflict" />
              <span>{item.studentName}</span>
              <span>{t('common.range', { start: formatWhen(item.startsAt, zone), end: formatWhen(item.endsAt, zone) })}</span>
              <span>{item.groupName}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export function Ok({ text }) {
  if (!text) return null
  return <p className="ok" role="status">{text}</p>
}

export function LinkButton({ to, children }) {
  return (
    <a
      className="button"
      href={to}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
        event.preventDefault()
        navigate(to)
      }}
    >
      {children}
    </a>
  )
}

export function InstallPanel() {
  const { t } = useI18n()
  const [, setTick] = useState(0)
  const [help, setHelp] = useState(false)
  useEffect(() => watchInstall(() => setTick((n) => n + 1)), [])
  const state = installState()
  const kind = installKind()
  async function go() {
    const result = await promptInstall()
    if (result === 'unavailable' || result === 'dismissed') setHelp(true)
  }
  if (state === 'installed') return <p className="ok" role="status">{t('install.installed')}</p>
  return (
    <div className="install-panel">
      <Button type="button" onClick={go}>{t('install.cta')}</Button>
      {help || state !== 'ready' ? (
        <div className="install-help">
          <p>{t('install.helpTitle')}</p>
          <p>{t(`install.${kind}`)}</p>
          <p className="hint">{t('install.linuxHint')}</p>
        </div>
      ) : null}
    </div>
  )
}

export function badgeCount(n) {
  return n > 99 ? '99+' : String(n)
}

export async function loadNames() {
  const students = await api('/api/class/students')
  const names = new Map()
  for (const student of students) names.set(student.id, student.fullName)
  return names
}

export function Toast({ text }) {
  if (!text) return null
  return <div className="toast" role="status">{text}</div>
}

export function go(path) {
  return (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    if (window.kamQuizActive) {
      window.dispatchEvent(new CustomEvent('kam-quiz-leave', { detail: path }))
      return
    }
    navigate(path)
  }
}
