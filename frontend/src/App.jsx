import { useEffect, useState } from 'react'
import { Home as HomeIcon, BookOpen, CalendarDays, Bell, Users, Moon, Sun, Languages, Shield } from 'lucide-react'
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
import { FeedbackForm, MyFeedback, AdminFeedback } from './pages/feedback.jsx'
import { Revise } from './revise/Revise.jsx'
import { BoardAgenda, BoardAttendance, BoardCalc, BoardFeedback, BoardFormat, BoardInbox, BoardMeeting, BoardMembers, BoardShort, BoardVotes } from './screens/restBoards.jsx'
import { BoardHistory, BoardInstall, BoardInvite, BoardOffline, BoardOverlap, BoardReminders, BoardSlots, BoardTour, BoardWizard } from './screens/lastBoards.jsx'
import { applyTheme, resolvedTheme, themeChoice } from './theme.js'
import { GuidedTour, tourDone } from './tour.jsx'
import { BrandMark, Empty, Notice, Skeleton, badgeCount, initials, go } from './ui.jsx'
import { Mascot } from './mascot.jsx'
import { avatarFor } from './photos.js'

export function App() {
  const { t, lang, setLanguage: setLang } = useI18n()
  const [user, setUser] = useState(undefined)
  const [path, setPath] = useState(currentPath)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && navigator.onLine === false)
  const [klass, setKlass] = useState(null)
  const [expired, setExpired] = useState(false)
  const [unread, setUnread] = useState(0)
  const [tour, setTour] = useState(false)
  const [themeTick, setThemeTick] = useState(0)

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
        if (me.language && !localStorage.getItem('kam-lang')) setLanguage(me.language)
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
    const onboarded = localStorage.getItem(`kam-onboard-${user.id}`) === '1' || localStorage.getItem('kam-seen') === '1'
    if (!onboarded && routeParts().parts[0] !== 'start') {
      navigate('/start')
      return
    }
    if (onboarded && !tourDone(user.id)) setTour(true)
  }, [user, path])

  const zone = klass?.timezone || 'Africa/Douala'
  const { parts } = routeParts()
  const page = renderPage({ parts, user, zone, expired, setUser, setUnread, klass })

  if (offline && parts[0] === 'never') {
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
        {here === 'register' || here === 'join' ? null : <PublicHeader here={here} landing={landing} />}
        <main id="content" className="public-main">{page}</main>
      </div>
    )
  }

  const links = [
    ['/home', t('nav.home'), HomeIcon, 'home'],
    ['/revise', t('nav.revise'), BookOpen, 'revise'],
    ['/agenda', t('nav.agenda'), CalendarDays, 'agenda'],
    ['/inbox', t('nav.alerts'), Bell, 'inbox'],
    ['/groups', t('nav.groups'), Users, 'groups'],
  ]

  const dark = resolvedTheme() === 'dark'
  const session = (parts[0] === 'revise' && ['practice', 'exam', 'cards', 'results'].includes(parts[1])) || parts[0] === 'announce' || parts[0] === 'install' || parts[0] === 'reminders' || parts[0] === 'start'

  return (
    <div className={`shell${session ? ' session-shell' : ''}`}>
      <a className="skip" href="#content">{t('nav.skip')}</a>
      <header className={`top${session ? ' session-top' : ''}`}>
        <a className="word lockup" href="/home" onClick={go('/home')}>
          <BrandMark size={36} />
          <span className="word-stack">
            <span>{pageTitle(parts, t, user)}</span>
            <small>{pageSubtitle(parts, t, user)}</small>
          </span>
        </a>
        <div className="actions">
          <span className="desktop-only-actions">
            <a className="icon-btn" href="/inbox" onClick={go('/inbox')} aria-label={t('nav.alerts')}>
              <Bell size={18} />
              {unread > 0 ? <span className="count">{badgeCount(unread)}</span> : null}
            </a>
          </span>
          {pageAction(parts, t, unread)}
          {(!parts[0] || parts[0] === 'home') ? (
            <>
              <span className="header-mascot"><Mascot state="idle" size={32} /></span>
              <a className="avatar" href="/settings" data-tour="profile" onClick={go('/settings')} aria-label={t('nav.settings')}>
                <img src={avatarFor(user.id)} alt="" />
                <span className="sr-only">{initials(user.fullName)}</span>
              </a>
            </>
          ) : null}
        </div>
      </header>
      <nav className="primary-nav" data-tour="nav" aria-label={t('nav.primary')}>
        <div className="nav-brand">
          <BrandMark size={42} />
          <span><strong>{t('app.name')}</strong><small>{user.className || 'ENSPY 4GI'}</small></span>
        </div>
        {links.map(([href, label, Icon, id]) => (
          <a key={href} href={href} data-tour={id} aria-current={current(href, parts) ? 'page' : undefined} onClick={go(href)}>
            <Icon size={18} />
            <span>{(!parts[0] || parts[0] === 'home') && href === '/inbox' ? t('b.navAlerts3') : (!parts[0] || parts[0] === 'home') && href === '/groups' ? t('b.navGroupsVotes') : label}</span>
            {href === '/inbox' && unread > 0 ? <span className="count">{badgeCount(unread)}</span> : null}
          </a>
        ))}
        {(!parts[0] || parts[0] === 'home') ? (
          <a href="/registry" aria-current={parts[0] === 'registry' ? 'page' : undefined} onClick={go('/registry')}>
            <Shield size={18} />
            <span>{t('b.navHistory')}</span>
          </a>
        ) : null}
        {user.admin ? (
          <a href="/admin" data-tour="admin" aria-current={parts[0] === 'admin' ? 'page' : undefined} onClick={go('/admin')}>
            <Shield size={18} />
            <span>{t('nav.admin')}</span>
          </a>
        ) : null}
        <div className="nav-foot">
          <div className="theme-row" data-tour="settings">
            {['light', 'dark', 'system'].map((mode) => (
              <button key={mode} type="button" className="seg" aria-pressed={themeChoice() === mode} onClick={() => { applyTheme(mode); setThemeTick((n) => n + 1) }}>
                {t(`settings.theme${mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System'}`)}
              </button>
            ))}
          </div>
          <p className="sync-pill" data-tour="offline">
            <span>{(!parts[0] || parts[0] === 'home') ? t('b.offlineOk') : t('b.synced')}</span>
            <small>{t('b.syncRecent')}</small>
            {parts[0] === 'home' || !parts[0] ? null : <small>{t('b.shortcut')}</small>}
          </p>
        </div>
      </nav>
      <main id="content" className="app-main page-enter">
        {offline ? <p className="offline-banner" role="status">{t('sync.offlineBanner')}</p> : null}
        {klass && klass.status === 'archived' ? <p className="banner" role="status"><span className="status status-archived">{t('status.archived')}</span> {t('state.archived')}</p> : null}
        {expired && parts[0] !== 'registry' ? <Expired user={user} /> : page}
      </main>
      <nav className={`bottom-nav${session ? ' hide-session' : ''}`} data-tour="nav" aria-label={t('nav.primary')}>
        {links.map(([href, label, Icon, id]) => (
          <a key={href} href={href} data-tour={id} aria-current={current(href, parts) ? 'page' : undefined} onClick={go(href)}>
            <span className="tab-ind" />
            <Icon size={20} />
            <span className="label">{label}</span>
          </a>
        ))}
      </nav>
      <GuidedTour active={tour} user={user} onDone={() => setTour(false)} />
    </div>
  )
}

function PublicHeader({ here, landing }) {
  const { t, lang, setLanguage: setLang } = useI18n()
  const [shrunk, setShrunk] = useState(false)
  const [tick, setTick] = useState(0)
  const dark = resolvedTheme() === 'dark'
  useEffect(() => {
    if (!landing) return undefined
    const onScroll = () => setShrunk(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [landing])
  return (
    <header className={`top public-top${shrunk ? ' is-shrunk' : ''}`}>
      <a className="word lockup" href="/" onClick={go('/')}>
        <BrandMark size={36} />
        <span>{t('app.name')}</span>
      </a>
      <div className="actions">
        {here !== 'login' ? <a className="button ghost desktop-only" href="/login" onClick={go('/login')}>{t('nav.login')}</a> : null}
        {here !== 'register' && here !== 'join' ? <a className="button" href="/register" onClick={go('/register')}>{t('land.code')}</a> : null}
      </div>
    </header>
  )
}

async function switchLang(lang, user, setUser, setLang) {
  const next = lang === 'fr' ? 'en' : 'fr'
  setLang(next)
  if (!user) return
  try {
    setUser(await api('/api/me', { method: 'PATCH', body: { language: next } }))
  } catch {
    /* local switch still applies */
  }
}

function renderPage({ parts, user, zone, expired, setUser, setUnread, klass }) {
  const [head, id] = parts
  if (!user) {
    if (head === 'register' || head === 'join') return <BoardInvite />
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
  if (head === 'start') return <BoardTour />
  if (head === 'agenda') return <BoardAgenda />
  if (head === 'attendance') return <BoardAttendance />
  if (head === 'announce' && id === 'slots') return <BoardSlots />
  if (head === 'announce' && id === 'overlap') return <BoardOverlap />
  if (head === 'announce') return <BoardWizard />
  if (head === 'offline' || head === 'hors-ligne') return <BoardOffline />
  if (head === 'install') return <BoardInstall />
  if (head === 'reminders') return <BoardReminders />
  if (head === 'meetings' && id) return <BoardMeeting />
  if (head === 'groups' && id) return <GroupDetail id={id} user={user} zone={zone} />
  if (head === 'groups') return <BoardMembers />
  if (head === 'changes' && id) return <ChangeDetail id={id} user={user} zone={zone} />
  if (head === 'votes' && id) return <VoteDetail id={id} zone={zone} />
  if (head === 'votes') return <BoardVotes />
  if (head === 'inbox') return <BoardInbox />
  if (head === 'registry' && id) return <RegistryEntry id={id} user={user} zone={zone} />
  if (head === 'registry') return <BoardHistory />
  if (head === 'admin' && id === 'feedback') return user.admin ? <AdminFeedback /> : <Denied />
  if (head === 'admin') return user.admin ? <Admin zone={zone} section={id || 'console'} /> : <Denied />
  if (head === 'settings') return <Settings user={user} onUser={setUser} />
  if (head === 'feedback' && id === 'mine') return <MyFeedback user={user} />
  if (head === 'feedback') return <BoardFeedback />
  if (head === 'login') return <Home user={user} zone={zone} />
  return <Missing />
}

function Denied() {
  return <Notice error={{ code: 'DROITS' }} />
}

function Missing() {
  return <Empty />
}

function pageTitle(parts, t, user) {
  const head = parts[0] || 'home'
  const sub = parts[1]
  const id = parts[1]
  if (head === 'home' || !parts[0]) return t('home.hello', { name: String(user.fullName || '').split(/\s+/)[0] })
  if (head === 'revise' && sub === 'practice' && resolvedTheme() === 'dark') return t('d.qcmTitle')
  if (head === 'revise' && sub === 'practice') return t('b.qcmHead')
  if (head === 'revise' && sub === 'cards') return t('b.cardsTitle')
  if (head === 'revise' && sub === 'exam') return t('b.examMode')
  if (head === 'revise' && sub === 'results') return t('b.resultsTitle')
  if (head === 'revise' && sub === 'mastery') return t('b.masteryHead')
  if (head === 'revise' && sub === 'library') return t('b.libTitle')
  if (head === 'revise' && sub === 'errors') return t('b.errTitle')
  if (head === 'revise' && sub === 'errors') return t('revise.errorsTitle')
  if (head === 'revise' && sub === 'short') return t('exercise.short.title')
  if (head === 'revise') return t('nav.revise')
  if (head === 'announce' && id === 'slots') return t('l.slotMobile')
  if (head === 'announce' && id === 'overlap') return t('l.ovMobile')
  if (head === 'announce') return t('l.newMeet')
  if (head === 'offline') return t('l.offTitle')
  if (head === 'install') return t('app.name')
  if (head === 'reminders') return ''
  if (head === 'registry') return t('b.navHistory')
  if (head === 'meetings') return t('l.meetMobile')
  if (head === 'attendance') return t('l.attMobile')
  if (head === 'agenda') return t('agenda.mobileTitle')
  if (head === 'inbox') return t('nav.alerts')
  if (head === 'groups') return t('groups.promoTitle')
  if (head === 'votes') return t('votes.pageTitle')
  if (head === 'admin' && sub === 'feedback') return t('feedback.inbox')
  if (head === 'admin' && sub === 'places') return t('admin.placesTitle')
  if (head === 'admin' && sub === 'import') return t('admin.importTitle')
  if (head === 'admin' && sub === 'settings') return t('admin.settingsTitle')
  if (head === 'admin' && sub === 'question') return t('admin.editorTitle')
  if (head === 'admin') return t('admin.consoleTitle')
  if (head === 'feedback') return t('feedback.title')
  if (head === 'settings') return t('settings.title')
  return t('app.name')
}

function pageSubtitle(parts, t, user) {
  const head = parts[0] || 'home'
  if ((head === 'home' || !parts[0]) && resolvedTheme() === 'dark') return t('d.homeSub')
  if (head === 'home' || !parts[0]) return t('b.homeSub')
  if (head === 'revise' && !parts[1] && resolvedTheme() === 'dark') return t('d.hubSub')
  if (head === 'revise' && !parts[1]) return t('revise.hubLead')
  if (head === 'revise' && ['cards', 'practice', 'exam', 'results'].includes(parts[1])) return ''
  if (head === 'revise' && parts[1] === 'mastery') return t('b.masterySub')
  if (head === 'revise' && parts[1] === 'library') return t('b.libSub')
  if (head === 'revise' && parts[1] === 'errors') return t('b.errSub')
  if (head === 'revise' && parts[1] === 'practice' && resolvedTheme() === 'dark') return t('d.qcmSub')
  if (head === 'revise' && parts[1] === 'practice') return ''
  if (head === 'agenda') return t('agenda.mobileLead')
  if (head === 'inbox') return t('inbox.pageLead')
  if (head === 'groups') return t('groups.promoLead')
  if (head === 'admin' && parts[1] === 'places') return t('admin.placesLead')
  if (head === 'admin' && parts[1] === 'import') return t('admin.importLead')
  if (head === 'admin' && parts[1] === 'settings') return t('admin.settingsLead')
  if (head === 'admin' && parts[1] === 'question') return t('admin.editorLead')
  if (head === 'admin' && parts[1] === 'feedback') return t('feedback.inboxLead')
  if (head === 'admin') return t('admin.consoleLead')
  return user.className || 'ENSPY 4GI'
}

function pageAction(parts, t, unread) {
  const head = parts[0] || 'home'
  if (head === 'revise' && !parts[1]) return <span className="chip warm">{t('revise.streakChip')}</span>
  if (head === 'revise' && parts[1] === 'practice' && resolvedTheme() === 'dark') return <span className="quiet">{t('b.report')}</span>
  if (head === 'revise' && parts[1] === 'practice') return <span className="chip warm">{t('b.timer')}</span>
  if (head === 'revise' && parts[1] === 'cards') return <span className="quiet">{t('b.cardCount')}</span>
  if (head === 'revise' && parts[1] === 'exam') return <span className="chip ok">{t('b.offlineChip')}</span>
  if (head === 'revise' && parts[1] === 'results') return <span className="chip ok">{t('b.passed')}</span>
  if (head === 'revise' && parts[1] === 'errors') return <span className="chip ok">{t('b.autosync')}</span>
  if (head === 'agenda') return <a className="button" href="/announce" onClick={go('/announce')}>{t('agenda.addMeeting')}</a>
  if (head === 'inbox') return <button type="button" className="chip">{t('inbox.markAllShort')}</button>
  if (head === 'groups') return <a className="button" href="/groups" onClick={go('/groups')}>{t('groups.invite')}</a>
  if (head === 'admin' && parts[1] === 'settings') return <span className="chip dark-chip">{t('admin.adminChip')}</span>
  if (head === 'admin' && (parts[1] === 'places' || parts[1] === 'import')) return <span className="chip">{t('admin.help')}</span>
  if (head === 'admin' && !parts[1]) return <a className="button" href="/announce" onClick={go('/announce')}>{t('admin.publishAlert')}</a>
  if (head === 'votes') return <span className="chip">{t('votes.openChip')}</span>
  return null
}

function current(href, parts) {
  const name = href.slice(1)
  if (name === 'home') return parts.length === 0 || ['home', 'start'].includes(parts[0])
  if (name === 'groups') return ['groups', 'votes', 'registry', 'more', 'changes'].includes(parts[0])
  if (name === 'agenda') return ['agenda', 'announce', 'meetings'].includes(parts[0])
  if (name === 'inbox') return parts[0] === 'inbox'
  return parts[0] === name
}
