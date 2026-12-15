import { useEffect, useState } from 'react'
import { api, clearCsrf } from './api.js'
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
import { Revise } from './revise/Revise.jsx'
import { Button, Empty, Notice, Skeleton } from './ui.jsx'

export function App() {
  const { t } = useI18n()
  const [user, setUser] = useState(undefined)
  const [path, setPath] = useState(currentPath)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && navigator.onLine === false)
  const [klass, setKlass] = useState(null)
  const [expired, setExpired] = useState(false)
  const [unread, setUnread] = useState(0)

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
    const name = window.location.pathname
    if (!localStorage.getItem('kam-seen') && (name === '/' || name === '/home')) navigate('/start')
  }, [user, path])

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
    return (
      <div className="sheet public">
        <header className="top">
          <a className="word" href="/login" onClick={(event) => go(event, '/login')}>{t('app.name')}</a>
        </header>
        <main id="content">{page}</main>
      </div>
    )
  }

  const links = [
    ['/home', t('nav.home')],
    ['/revise', t('nav.revise')],
    ['/agenda', t('nav.agenda')],
    ['/inbox', t('nav.inbox')],
    ['/more', t('nav.more')],
  ]

  return (
    <div className="shell">
      <a className="skip" href="#content">{t('nav.skip')}</a>
      <header className="top">
        <a className="word" href="/home" onClick={(event) => go(event, '/home')}>
          <span>{t('app.name')}</span>
          <small>{t('app.tagline')}</small>
        </a>
        <div className="actions">
          <a className="button" href="/announce" onClick={(event) => go(event, '/announce')}>{t('nav.announce')}</a>
          <Button type="button" variant="ghost" onClick={async () => { await api('/api/auth/logout', { method: 'POST', body: {} }); clearCsrf(); setUser(null); navigate('/login') }}>{t('nav.logout')}</Button>
        </div>
      </header>
      <nav aria-label={t('nav.primary')}>
        {links.map(([href, label]) => (
          <a key={href} href={href} aria-current={current(href, parts) ? 'page' : undefined} onClick={(event) => go(event, href)}>
            {label}
            {href === '/inbox' && unread > 0 ? <span className="count">{unread}</span> : null}
          </a>
        ))}
      </nav>
      <main id="content">
        {klass && klass.status === 'archived' ? <p className="banner" role="status"><span className="status status-archived">{t('status.archived')}</span> {t('state.archived')}</p> : null}
        {expired && parts[0] !== 'registry' ? <Expired user={user} /> : page}
      </main>
    </div>
  )
}

function renderPage({ parts, user, zone, expired, setUser, setUnread, klass }) {
  const [head, id] = parts
  if (!user) {
    if (head === 'register') return <Register />
    if (head === 'forgot') return <Forgot />
    if (head === 'reset') return <TokenForm purpose="reset" />
    if (head === 'verify') return <TokenForm purpose="verify" />
    return <Login onUser={setUser} />
  }
  if (expired && head !== 'registry' && head !== 'revise') return null
  if (!head || head === 'home') return <Home user={user} zone={zone} />
  if (head === 'revise') return <Revise user={user} archived={klass?.status === 'archived'} />
  if (head === 'more') return <More user={user} />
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
  if (name === 'home') return parts.length === 0 || parts[0] === 'home'
  return parts[0] === name
}

function go(event, path) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  navigate(path)
}
