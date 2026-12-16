import { useEffect, useState } from 'react'
import { api, logout } from './api.js'
import { setLanguage, useI18n } from './i18n.js'
import { currentPath, navigate, routeParts } from './nav.js'
import { Forgot, Login, Register, TokenForm } from './pages/auth.jsx'
import { Agenda } from './pages/agenda.jsx'
import { Admin } from './pages/admin.jsx'
import { ChangeDetail, GroupDetail, Groups } from './pages/groups.jsx'
import { Home } from './pages/home.jsx'
import { Inbox } from './pages/inbox.jsx'
import { Announce, MeetingDetail } from './pages/meetings.jsx'
import { Expired, Registry, RegistryEntry } from './pages/registry.jsx'
import { Offline, Onboarding, Settings } from './pages/settings.jsx'
import { VoteDetail, Votes } from './pages/votes.jsx'
import { More } from './pages/more.jsx'
import { Landing } from './pages/landing.jsx'
import { Revise } from './revise/Revise.jsx'
import { resolvedTheme, toggleTheme } from './theme.js'
import { GuidedTour, tourDone } from './tour.jsx'
import { BrandMark, Empty, Notice, Skeleton, badgeCount, initials } from './ui.jsx'

export function App() {
  const { t } = useI18n()
  const [user, setUser] = useState(undefined)
  const [path, setPath] = useState(currentPath)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && navigator.onLine === false)
  const [klass, setKlass] = useState(null)
  const [expired, setExpired] = useState(false)
  const [unread, setUnread] = useState(0)
  const [tour, setTour] = useState(false)

  useEffect(() => {
    const onPath = () => setPath(currentPath())
    window.addEventListener('popstate', onPath)
    return () => window.removeEventListener('popstate', onPath)
  }, [])

  useEffect(() => {
    const off = () => setOffline(true)
    const on = () => setOffline(false)
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => {
      window.removeEventListener('offline', off)
      window.removeEventListener('online', on)
    }
  }, [])

  useEffect(() => {
    let live = true
    api('/api/me')
      .then((me) => {
        if (!live) return
        setUser(me)
        if (me.language) setLanguage(me.language)
      })
      .catch(() => { if (live) setUser(null) })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let live = true
    api('/api/class')
      .then((row) => { if (live) { setKlass(row); setExpired(false) } })
      .catch((error) => { if (live && error.code === 'ACCESS_EXPIRED') setExpired(true) })
    api('/api/inbox/unread-count')
      .then((row) => { if (live) setUnread(row.count || 0) })
      .catch(() => {})
    return () => { live = false }
  }, [user, path])

  useEffect(() => {
    if (!user) return
    if (!tourDone()) setTour(true)
  }, [user])

  const zone = klass?.timezone || 'UTC'
  const { parts } = routeParts()
  const page = renderPage({ parts, user, zone, expired, setUser, setUnread, klass })

  if (offline && parts[0] !== 'revise') {
    return (
      <main id="content" className="sheet">
        <Offline />
      </main>
    )
  }

  if (user === undefined) {
    return <main id="content" className="sheet"><Skeleton lines={4} /></main>
  }

  if (!user) {
    const landing = !parts[0] || parts[0] === 'home'
    const here = parts[0] || ''
    return (
      <div className={landing ? 'landing-shell' : 'sheet public'}>
        <a className="skip" href="#content">{t('nav.skip')}</a>
        <header className="top public-top">
          <a className="word lockup" href="/" onClick={(event) => go(event, '/')}>
            <BrandMark size={36} />
            <span>{t('app.name')}</span>
          </a>
          <div className="actions">
            <LanguageButton />
            <ThemeButton t={t} />
            {here !== 'login' ? (
              <a className="button ghost" href="/login" onClick={(event) => go(event, '/login')}>{t('nav.login')}</a>
            ) : null}
            {here !== 'register' && here !== 'join' ? (
              <a className="button" href="/register" onClick={(event) => go(event, '/register')}>{t('nav.register')}</a>
            ) : null}
          </div>
        </header>
        <main id="content" className="public-main">{page}</main>
      </div>
    )
  }

  const links = [
    ['/home', t('nav.home'), 'home'],
    ['/revise', t('nav.revise'), 'revise'],
    ['/agenda', t('nav.agenda'), 'agenda'],
    ['/inbox', t('nav.inbox'), 'inbox'],
    ['/more', t('nav.more'), 'more'],
  ]

  return (
    <div className="shell">
      <a className="skip" href="#content">{t('nav.skip')}</a>
      <header className="top">
        <a className="word lockup" href="/home" onClick={(event) => go(event, '/home')}>
          <BrandMark size={36} />
          <span className="word-stack">
            <small>{t('home.class', { name: user.className })}</small>
            <span>{t('app.name')}</span>
          </span>
        </a>
        <div className="actions">
          <LanguageButton user={user} onUser={setUser} />
          <ThemeButton t={t} />
          <a className="icon-btn" href="/inbox" onClick={(event) => go(event, '/inbox')} aria-label={t('nav.inbox')} title={t('nav.inbox')}>
            <NavIcon name="inbox" />
            {unread > 0 ? <span className="count">{badgeCount(unread)}</span> : null}
          </a>
          <a className="avatar" href="/settings" data-tour="profile" onClick={(event) => go(event, '/settings')} aria-label={t('nav.settings')} title={t('nav.settings')}>
            {initials(user.fullName)}
          </a>
          <button
            type="button"
            className="button ghost logout-btn"
            onClick={async () => {
              try {
                await logout()
              } finally {
                setUser(null)
                navigate('/login')
              }
            }}
          >
            {t('nav.logout')}
          </button>
        </div>
      </header>
      <nav className="primary-nav" data-tour="nav" aria-label={t('nav.primary')}>
        <div className="nav-brand">
          <BrandMark size={42} />
          <span><strong>{t('app.name')}</strong><small>{t('home.class', { name: user.className })}</small></span>
        </div>
        <p className="nav-caption">{t('nav.primary')}</p>
        {links.map(([href, label, icon]) => (
          <a key={href} href={href} data-tour={icon} aria-current={current(href, parts) ? 'page' : undefined} onClick={(event) => go(event, href)}>
            <NavIcon name={icon} />
            <span>{label}</span>
            {href === '/inbox' && unread > 0 ? <span className="count">{badgeCount(unread)}</span> : null}
          </a>
        ))}
      </nav>
      <main id="content" className="app-main">
        {klass && klass.status === 'archived' ? <p className="banner" role="status"><span className="status status-archived">{t('status.archived')}</span> {t('state.archived')}</p> : null}
        {expired && parts[0] !== 'registry' ? <Expired user={user} /> : page}
      </main>
      <GuidedTour active={tour} onDone={() => setTour(false)} />
    </div>
  )
}

function renderPage({ parts, user, zone, expired, setUser, setUnread, klass }) {
  const [head, id] = parts
  if (!user) {
    if (head === 'register' || head === 'join') return <Register />
    if (head === 'forgot') return <Forgot />
    if (head === 'reset') return <TokenForm purpose="reset" />
    if (head === 'verify') return <TokenForm purpose="verify" />
    if (head === 'login') return <Login onUser={setUser} />
    return <Landing />
  }
  if (expired && head !== 'registry' && head !== 'revise') return null
  if (!head || head === 'home') return <Home user={user} zone={zone} />
  if (head === 'revise') return <Revise user={user} archived={klass?.status === 'archived'} />
  if (head === 'more') return <More user={user} onUser={setUser} />
  if (head === 'start') return <Onboarding />
  if (head === 'agenda') return <Agenda zone={zone} />
  if (head === 'announce') return <Announce user={user} zone={zone} />
  if (head === 'meetings' && id) return <MeetingDetail id={id} user={user} zone={zone} />
  if (head === 'groups' && id) return <GroupDetail id={id} user={user} zone={zone} />
  if (head === 'groups') return <Groups user={user} />
  if (head === 'changes' && id) return <ChangeDetail id={id} user={user} zone={zone} />
  if (head === 'votes' && id) return <VoteDetail id={id} zone={zone} />
  if (head === 'votes') return <Votes user={user} zone={zone} />
  if (head === 'inbox') return <Inbox zone={zone} onRead={() => api('/api/inbox/unread-count').then((row) => setUnread(row.count || 0)).catch(() => {})} />
  if (head === 'registry' && id) return <RegistryEntry id={id} user={user} zone={zone} />
  if (head === 'registry') return <Registry zone={zone} />
  if (head === 'admin') return user.admin ? <Admin zone={zone} /> : <Denied />
  if (head === 'settings') return <Settings user={user} onUser={setUser} />
  if (head === 'login') return <Home user={user} zone={zone} />
  return <Missing />
}

function Denied() {
  return <Notice error={{ code: 'DROITS' }} />
}

function Missing() {
  return <Empty />
}

function current(href, parts) {
  const name = href.slice(1)
  if (name === 'home') return parts.length === 0 || ['home', 'start'].includes(parts[0])
  if (name === 'more') return ['more', 'groups', 'votes', 'registry', 'settings', 'admin', 'changes'].includes(parts[0])
  if (name === 'agenda') return ['agenda', 'announce', 'meetings'].includes(parts[0])
  return parts[0] === name
}

function go(event, path) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  navigate(path)
}

function LanguageButton({ user, onUser }) {
  const { t, lang, setLanguage: setLang } = useI18n()
  const next = lang === 'fr' ? 'en' : 'fr'
  return (
    <button
      type="button"
      className="icon-btn lang-btn"
      onClick={async () => {
        setLang(next)
        if (!user || !onUser) return
        try {
          onUser(await api('/api/me', { method: 'PATCH', body: { language: next } }))
        } catch {
          /* local switch still applies */
        }
      }}
      data-tour="lang"
      aria-label={next === 'en' ? t('settings.languageToEn') : t('settings.languageToFr')}
      title={next === 'en' ? t('settings.languageToEn') : t('settings.languageToFr')}
    >
      <span aria-hidden="true">{next.toUpperCase()}</span>
    </button>
  )
}

function ThemeButton({ t }) {
  const [, setTick] = useState(0)
  const dark = resolvedTheme() === 'dark'
  return (
    <button type="button" className="icon-btn" data-tour="theme" onClick={() => { toggleTheme(); setTick((n) => n + 1) }} aria-label={dark ? t('settings.themeLight') : t('settings.themeDark')} title={dark ? t('settings.themeLight') : t('settings.themeDark')}>
      <NavIcon name={dark ? 'sun' : 'moon'} />
    </button>
  )
}

function NavIcon({ name }) {
  const d = {
    home: 'M4 11l8-7 8 7v9H4z',
    revise: 'M6 4h9l5 5v11H6z M15 4v5h5',
    agenda: 'M5 6h14v14H5z M5 10h14 M9 3v4 M15 3v4',
    inbox: 'M4 6h16v12H4z M4 6l8 7 8-7',
    more: 'M6 12h.01M12 12h.01M18 12h.01',
    moon: 'M16 4a8 8 0 11-8 12 7 7 0 008-12z',
    sun: 'M12 4v2 M12 18v2 M4 12h2 M18 12h2 M12 8a4 4 0 100 8 4 4 0 000-8z',
  }[name]
  return (
    <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
