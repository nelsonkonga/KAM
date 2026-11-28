import { api } from './api.js'
import { formatWhen } from './format.js'
import { errorText, useI18n } from './i18n.js'
import { navigate } from './nav.js'

export function Button({ variant, children, ...props }) {
  const name = variant ? `button ${variant}` : 'button'
  return (
    <button className={name} {...props}>
      {children}
    </button>
  )
}

export function Field({ id, label, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? <p className="hint" id={`${id}-hint`}>{hint}</p> : null}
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

export function Photo({ square = false }) {
  const { t } = useI18n()
  if (square) {
    return (
      <figure className="photo photo-square">
        <img src="/photos/study-square.webp" alt={t('photo.study')} width="800" height="800" />
        <figcaption>
          {t('photo.credit', { name: 'REINKRIJGSMAN' })}{' '}
          <a href="https://www.pexels.com/photo/1438072/">{t('photo.source')}</a>
        </figcaption>
      </figure>
    )
  }
  return (
    <figure className="photo">
      <img
        src="/photos/study-960.webp"
        srcSet="/photos/study-640.webp 640w, /photos/study-960.webp 960w, /photos/study-1280.webp 1280w"
        sizes="(max-width: 800px) 100vw, 42rem"
        alt={t('photo.study')}
        width="1280"
        height="720"
      />
      <figcaption>
        {t('photo.credit', { name: 'REINKRIJGSMAN' })}{' '}
        <a href="https://www.pexels.com/photo/1438072/">{t('photo.source')}</a>
      </figcaption>
    </figure>
  )
}

export function Empty({ text }) {
  const { t } = useI18n()
  return (
    <div className="empty">
      <Photo square />
      <p>{text || t('state.empty')}</p>
    </div>
  )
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
  const path = {
    free: 'M4 12h16',
    busy: 'M6 6h12v12H6z',
    conflict: 'M12 3l9 18H3z',
    present: 'M5 12l5 5 9-10',
    absent: 'M6 12h12',
    archived: 'M4 8h16v11H4zM8 8V5h8v3',
  }[kind]
  return (
    <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function Notice({ error, zone }) {
  const { t } = useI18n()
  if (!error) return null
  const conflicts = Array.isArray(error.data?.conflicts) ? error.data.conflicts : []
  return (
    <div className="notice" role="alert">
      <p>{errorText(error.code)}</p>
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

export async function loadNames() {
  const students = await api('/api/class/students')
  const names = new Map()
  for (const student of students) names.set(student.id, student.fullName)
  return names
}
