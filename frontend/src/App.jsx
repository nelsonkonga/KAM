import { useEffect, useState } from 'react'
import { Home as HomeIcon, BookOpen, CalendarDays, Bell, Users, Shield, History, CircleHelp } from 'lucide-react'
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
import { AdminFeedback, FeedbackForm, MyFeedback } from './pages/feedback.jsx'
import { Revise } from './revise/Revise.jsx'
import { BoardAgenda, BoardAttendance, BoardCalc, BoardFeedback, BoardFormat, BoardInbox, BoardMeeting, BoardMembers, BoardMine, BoardShort, BoardVoteResults, BoardVotes } from './screens/restBoards.jsx'
import { BoardHistory, BoardInstall, BoardInvite, BoardOffline, BoardOverlap, BoardReminders, BoardSlots, BoardTour, BoardWizard } from './screens/lastBoards.jsx'
import { resolvedTheme } from './theme.js'
import { GuidedTour, markTourDone, tourDone, tourState } from './tour.jsx'
import { examBadge, syncLabel } from './format.js'
import { BrandMark, Empty, Notice, Skeleton, badgeCount, initials, go } from './ui.jsx'
import { missedIds } from './revise/logic/progress.js'
import { Mascot } from './mascot.jsx'

export function App() {
  const { t, lang, setLanguage: setLang } = useI18n()
  const [user, setUser] = useState(undefined)
  const [path, setPath] = useState(currentPath)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && navigator.onLine === false)
  const [klass, setKlass] = useState(null)
  const [expired, setExpired] = useState(false)
  const [unread, setUnread] = useState(0)
  const [tour, setTour] = useState(false)
  const [syncedAt, setSyncedAt] = useState(() => {
    try { return Number(localStorage.getItem('kam-sync-at')) || 0 } catch { return 0 }
  })
  const [help, setHelp] = useState(false)
  const [tourTick, setTourTick] = useState(0)
  const [errorTick, setErrorTick] = useState(0)
  const [leaveTo, setLeaveTo] = useState('')

  useEffect(() => {
    const onPath = () => setPath(currentPath())
    const onTour = () => setTourTick((n) => n + 1)
    window.addEventListener('popstate', onPath)
    window.addEventListener('kam-tour-step', onTour)
    const onErrors = () => setErrorTick((n) => n + 1)
    window.addEventListener('kam-revise-errors', onErrors)
    const onLeave = (event) => setLeaveTo(event.detail || '/revise')
    const onEscape = (event) => {
      if (event.key !== 'Escape' || !window.kamQuizActive) return
      event.preventDefault()
      setLeaveTo('/revise')
    }
    window.addEventListener('kam-quiz-leave', onLeave)
    window.addEventListener('keydown', onEscape)
    return () => {
      window.removeEventListener('popstate', onPath)
      window.removeEventListener('kam-tour-step', onTour)
      window.removeEventListener('kam-revise-errors', onErrors)
      window.removeEventListener('kam-quiz-leave', onLeave)
      window.removeEventListener('keydown', onEscape)
    }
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
    const timer = window.setTimeout(() => { if (live) setUser((current) => (current === undefined ? null : current)) }, 8000)
    api('/api/me')
      .then((me) => {
        if (!live) return
        setUser(me)
        rememberUser(me)
        applyUserLanguage(me)
      })
      .catch(() => { if (live) setUser(null) })
      .finally(() => window.clearTimeout(timer))
    return () => { live = false; window.clearTimeout(timer) }
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let live = true
    api('/api/class')
      .then((row) => {
        if (!live) return
        setKlass(row)
        setExpired(false)
        const now = Date.now()
        setSyncedAt(now)
        try { localStorage.setItem('kam-sync-at', String(now)) } catch { /* ignore */ }
      })
      .catch((error) => { if (live && error.code === 'ACCESS_EXPIRED') setExpired(true) })
    api('/api/inbox')
      .then((rows) => { if (live) setUnread((rows || []).filter((row) => !row.read && row.type !== 'email_failed').length) })
      .catch(() => {})
    return () => { live = false }
  }, [user, path])

  useEffect(() => {
    if (!user) return
    rememberUser(user)
    applyUserLanguage(user)
    const state = tourState(user.id)
    if (state !== 'fresh') return
    let offered = ''
    try { offered = sessionStorage.getItem('kam-tour-offered') || '' } catch { offered = '' }
    if (offered === String(user.id)) return
    try { sessionStorage.setItem('kam-tour-offered', String(user.id)) } catch { /* ignore */ }
    if (routeParts().parts[0] !== 'start') navigate('/start')
  }, [user])

  const zone = klass?.timezone || 'Africa/Douala'
  const { parts } = routeParts()

  useEffect(() => {
    if (user && parts[0] === 'login') navigate('/home')
  }, [user, path])
  const page = renderPage({ parts, user, zone, expired, setUser, setUnread, klass })

  if (offline && parts[0] === 'never') {
    return (
      <main id="content" className="sheet">
        <Offline />
      </main>
    )
  }

  const publicRoute = !parts[0] || ['home', 'login', 'register', 'join', 'forgot', 'reset', 'verify', 'install'].includes(parts[0])

  if (user === undefined && (!publicRoute || parts[0] === 'home' || parts[0] === 'login')) {
    return <main id="content" className="sheet session-wait"><Skeleton lines={4} /></main>
  }

  if (!user) {
    const landing = !parts[0] || parts[0] === 'home'
    const here = parts[0] || ''
    const publicPage = user === undefined && parts[0] === 'start' ? <Landing /> : page
    return (
      <div className={landing || parts[0] === 'start' ? 'landing-shell' : 'sheet public'}>
        <a className="skip" href="#content">{t('nav.skip')}</a>
        {here === 'register' || here === 'join' ? null : <PublicHeader here={here} landing={landing || parts[0] === 'start'} />}
        <main id="content" className="public-main">{publicPage}</main>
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
  const session = (parts[0] === 'revise' && ['practice', 'exam'].includes(parts[1])) || ['announce', 'install', 'reminders', 'start'].includes(parts[0])
  const bare = parts[0] === 'hors-ligne'
  const logoOnly = ['install', 'reminders'].includes(parts[0])
  const homeChrome = (!parts[0] || parts[0] === 'home') && !dark

  return (
    <div className={`shell${session ? ' session-shell' : ''}${homeChrome ? ' home-chrome' : ''}`}>
      <a className="skip" href="#content">{t('nav.skip')}</a>
      <header className={`top${session ? ' session-top' : ''}${bare ? ' hide-session' : ''}${logoOnly ? ' logo-only' : ''}${(!parts[0] || parts[0] === 'home') ? ' home-top' : ''}${parts[0] === 'admin' && parts[1] === 'places' ? ' places-top' : ''}${(parts[0] === 'revise' && (parts[1] === 'table' || parts[1] === 'paper' || (parts[1] === 'practice' && dark))) ? ' report-under' : ''}${parts[0] === 'votes' ? ' vote-top' : ''}${parts[0] === 'revise' && parts[1] === 'results' ? ' results-top' : ''}${parts[0] === 'revise' && parts[1] === 'practice' && new URLSearchParams(window.location.search).get('signaler') === '1' ? ' signaler-top' : ''}${parts[0] === 'start' ? ' tour-top' : ''}${parts[0] === 'revise' && !parts[1] ? ' hub-lead' : ''}`}>
        <a className="word lockup" href="/home" onClick={go('/home')}>
          <BrandMark size={36} />
          <span className="word-stack">
            <span>{pageTitle(parts, t, user)}</span>
            <small>{pageSubtitle(parts, t, user, unread, errorTick)}</small>
          </span>
        </a>
        <div className="actions">
          <span className="desktop-only-actions">
            <a className="icon-btn" href="/inbox" onClick={go('/inbox')} aria-label={t('nav.alerts')}>
              <Bell size={18} />
              {unread > 0 ? <span className="count">{badgeCount(unread)}</span> : null}
            </a>
          </span>
          {pageAction(parts, t, unread, user)}
          {(!parts[0] || parts[0] === 'home') ? (
            <>
              {dark ? null : <span className="header-mascot desktop-only"><Mascot state="idle" size={32} /></span>}
              <a className="avatar" href="/settings" data-tour="profile" onClick={go('/settings')} aria-label={t('nav.settings')}>
                <span aria-hidden="true">{initials(user.fullName)}</span>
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
            <span>{label}</span>
            {href === '/inbox' && unread > 0 ? <span className="count">{badgeCount(unread)}</span> : null}
          </a>
        ))}
        <a href="/registry" aria-current={parts[0] === 'registry' ? 'page' : undefined} onClick={go('/registry')}>
          <History size={18} />
          <span>{t('nav.registry')}</span>
        </a>
        {user.admin ? (
          <a href="/admin" data-tour="admin" aria-current={parts[0] === 'admin' ? 'page' : undefined} onClick={go('/admin')}>
            <Shield size={18} />
            <span>{t('nav.admin')}</span>
          </a>
        ) : null}
        {user.admin && parts[0] === 'admin' && parts[1] === 'feedback' ? <span className="nav-pill">{t('feedback.navNew')}</span> : null}
        <div className="nav-foot">
          <p className="sync-pill" data-tour="offline">
            <span>{offline ? t('sync.offlineBanner') : t('b.synced')}</span>
            <small>{syncedAt ? t('sync.justNowShort') : t('sync.never')}</small>
          </p>
          {(!parts[0] || parts[0] === 'home') ? null : <button type="button" className="text-button shortcut" onClick={() => setHelp(true)}>{t('b.shortcut')}</button>}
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
      {leaveTo ? (
        <div className="help-sheet" role="dialog" aria-modal="true" aria-labelledby="leave-title">
          <div className="card">
            <h2 id="leave-title">{t('revise.quit')}</h2>
            <p>{t('revise.quitConfirm')}</p>
            <div className="actions">
              <button type="button" className="button ghost" onClick={() => setLeaveTo('')}>{t('revise.stay')}</button>
              <button type="button" className="button" onClick={() => { const next = leaveTo; setLeaveTo(''); window.kamQuizActive = false; navigate(next) }}>{t('revise.quit')}</button>
            </div>
          </div>
        </div>
      ) : null}
      {help ? (
        <div className="help-sheet" role="dialog" aria-modal="true" aria-labelledby="help-title">
          <div className="card">
            <h2 id="help-title">{t('help.title')}</h2>
            <p>{t('help.body')}</p>
            <button type="button" className="button" onClick={() => setHelp(false)}>{t('help.close')}</button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function rememberUser(user) {
  if (!user?.id) return
  try { localStorage.setItem('kam-user-id', String(user.id)) } catch { /* ignore */ }
}

function applyUserLanguage(user) {
  if (user?.language !== 'fr' && user?.language !== 'en') return
  try {
    if (sessionStorage.getItem('kam-lang-applied') === String(user.id)) return
    sessionStorage.setItem('kam-lang-applied', String(user.id))
  } catch {
    /* apply anyway */
  }
  setLanguage(user.language)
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
      {landing ? (
        <nav className="land-nav desktop-only" aria-label={t('app.name')}>
          <a href="#reviser">{t('land.navRev')}</a>
          <a href="#exercices">{t('land.navEx')}</a>
          <a href="#agenda">{t('land.navAg')}</a>
          <a href="#groupes">{t('land.navGr')}</a>
          <a href="#questions">{t('land.navQ')}</a>
        </nav>
      ) : null}
      <div className="actions">
        {here !== 'login' && !landing ? <a className="button ghost" href="/login" onClick={go('/login')}>{t('nav.login')}</a> : null}
        {landing ? <a className="button ghost land-login" href="/login" onClick={go('/login')}>{t('land.login')}</a> : null}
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
    if (head === 'install') return <BoardInstall />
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
  if (head === 'agenda') return <Agenda zone={zone} />
  if (head === 'attendance') return <Agenda zone={zone} />
  if (head === 'announce') return <Announce user={user} zone={zone} />
  if (head === 'offline' || head === 'hors-ligne') return <BoardOffline />
  if (head === 'install') return <BoardInstall />
  if (head === 'reminders') return <BoardReminders />
  if (head === 'meetings' && id) return <MeetingDetail id={id} user={user} zone={zone} />
  if (head === 'groups' && id) return <GroupDetail id={id} user={user} zone={zone} />
  if (head === 'groups') return <Groups user={user} />
  if (head === 'changes' && id) return <ChangeDetail id={id} user={user} zone={zone} />
  if (head === 'votes' && id) return <VoteDetail id={id} zone={zone} />
  if (head === 'votes') return <Votes user={user} zone={zone} />
  if (head === 'inbox') return <Inbox zone={zone} onRead={() => api('/api/inbox').then((rows) => setUnread((rows || []).filter((row) => !row.read && row.type !== 'email_failed').length)).catch(() => {})} />
  if (head === 'registry' && id) return <RegistryEntry id={id} user={user} zone={zone} />
  if (head === 'registry') return <Registry zone={zone} />
  if (head === 'admin' && id === 'feedback') return user.admin ? <AdminFeedback /> : <Denied />
  if (head === 'admin') return user.admin ? <Admin zone={zone} /> : <Denied />
  if (head === 'settings') return <Settings user={user} onUser={setUser} />
  if (head === 'feedback' && id === 'mine') return <MyFeedback user={user} />
  if (head === 'feedback') return <FeedbackForm user={user} />
  if (head === 'login') return <Home user={user} zone={zone} />
  return <Missing />
}

function reviseErrorCount() {
  try {
    const subjects = JSON.parse(localStorage.getItem('kam-revise-subjects') || '[]')
    const chosen = subjects.find((row) => row.status === 'published') || subjects[0]
    if (!chosen) return 0
    const events = JSON.parse(localStorage.getItem(`kam-revise-events-${chosen.id}`) || '[]')
    return missedIds(events).length
  } catch {
    return 0
  }
}

function tourStep() {
  const n = Number(document.documentElement.dataset.tourStep || '1')
  return n === 2 || n === 3 ? n : 1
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
  if (head === 'revise' && sub === 'practice') return t('revise.delayedShort')
  if (head === 'revise' && sub === 'cards') return t('revise.cardsTitle')
  if (head === 'revise' && sub === 'exam') return t('b.examMode')
  if (head === 'revise' && sub === 'results') return t('b.resultsTitle')
  if (head === 'revise' && sub === 'mastery') return t('b.masteryHead')
  if (head === 'revise' && sub === 'library') return t('b.libTitle')
  if (head === 'revise' && sub === 'errors') return t('b.errTitle')
  if (head === 'revise' && sub === 'errors') return t('revise.errorsTitle')
  if (head === 'revise' && sub === 'short') return t('exercise.short.title')
  if (head === 'revise' && sub === 'table') return t('l.tableMobile')
  if (head === 'revise' && sub === 'paper') return t('l.paperMobile')
  if (head === 'revise' && sub === 'mixed') return t('l.mixMobile')
  if (head === 'revise' && sub === 'format') return t('l.fmtMobile')
  if (head === 'revise' && sub === 'calc') return t('l.calcMobile')
  if (head === 'revise') return t('nav.revise')
  if (head === 'announce' && id === 'slots') return t('l.slotMobile')
  if (head === 'announce' && id === 'overlap') return t('l.ovMobile')
  if (head === 'announce') return t('l.newMeet')
  if (head === 'hors-ligne' || head === 'offline') return t('l.offTitle')
  if (head === 'install') return t('app.name')
  if (head === 'start') return t('onboard.step', { n: String(tourStep()) })
  if (head === 'reminders') return ''
  if (head === 'registry') return t('l.histMobile')
  if (head === 'meetings') return t('l.meetMobile')
  if (head === 'attendance') return t('l.attMobile')
  if (head === 'agenda') return t('agenda.mobileTitle')
  if (head === 'inbox') return t('nav.alerts')
  if (head === 'groups') return t('groups.promoTitle')
  if (head === 'votes' && parts[1]) return t('r.resultsTitle')
  if (head === 'votes') return t('r.voteMobile')
  if (head === 'feedback' && parts[1] === 'mine') return t('r.mineTitle')
  if (head === 'admin' && sub === 'feedback') return t('feedback.inboxMobile')
  if (head === 'admin' && sub === 'places') return t('admin.placesTitle')
  if (head === 'admin' && sub === 'import') return t('admin.importTitle')
  if (head === 'admin' && sub === 'settings') return t('admin.settingsTitle')
  if (head === 'admin' && sub === 'question') return t('admin.editorTitle')
  if (head === 'admin') return t('admin.title')
  if (head === 'feedback') return t('feedback.title')
  if (head === 'settings') return t('settings.title')
  return t('app.name')
}

function pageSubtitle(parts, t, user, unread, errorTick) {
  const head = parts[0] || 'home'
  if ((head === 'home' || !parts[0]) && resolvedTheme() === 'dark') return t('d.homeSub')
  if (head === 'home' || !parts[0]) return t('b.homeSub')
  if (head === 'revise' && !parts[1] && resolvedTheme() === 'dark') return t('d.hubSub')
  if (head === 'revise' && !parts[1]) return t('revise.hubLead')
  if (head === 'revise' && ['cards', 'practice', 'exam', 'results'].includes(parts[1])) return ''
  if (head === 'revise' && parts[1] === 'mastery') return t('b.masterySub')
  if (head === 'revise' && parts[1] === 'library') return t('b.libSub')
  if (head === 'revise' && parts[1] === 'errors') {
    const n = reviseErrorCount()
    return n === 1 ? t('revise.errorsSubOne') : t('revise.errorsSub', { n: String(n) })
  }
  if (head === 'revise' && parts[1] === 'table') return t('l.tableMobileSub')
  if (head === 'revise' && parts[1] === 'paper') return t('l.paperMobileSub')
  if (head === 'revise' && parts[1] === 'calc') return t('l.calcMobileSub')
  if (head === 'revise' && parts[1] === 'short') return t('r.shortMobileSub')
  if (head === 'revise' && parts[1] === 'format') return t('l.fmtMobileSub')
  if (head === 'revise' && parts[1] === 'mixed') return t('l.mixMobileSub')
  if (head === 'announce' && !parts[1]) return t('l.wizardSub')
  if (head === 'announce' && parts[1] === 'slots') return t('l.slotMobileSub')
  if (head === 'announce' && parts[1] === 'overlap') return t('l.ovMobileSub')
  if (head === 'meetings') return user.className || ''
  if (head === 'attendance') return t('l.attMobileSubReal')
  if (head === 'hors-ligne') return ''
  if (head === 'revise' && parts[1] === 'practice') return t('revise.delayedLead')
  if (head === 'agenda') return ''
  if (head === 'inbox') return unread === 1 ? t('inbox.pageLeadOne') : t('inbox.pageLead', { n: String(unread || 0) })
  if (head === 'groups') return t('groups.promoLead')
  if (head === 'votes' && parts[1]) return t('r.resultsSub')
  if (head === 'votes') return t('votes.mobileLead')
  if (head === 'feedback' && parts[1] === 'mine') return t('r.mineSub')
  if (head === 'feedback') return t('r.fbLead')
  if (head === 'admin' && parts[1] === 'places') return t('admin.placesLead')
  if (head === 'admin' && parts[1] === 'import') return t('admin.importLead')
  if (head === 'admin' && parts[1] === 'settings') return t('admin.settingsLead')
  if (head === 'admin' && parts[1] === 'question') return t('admin.editorLead')
  if (head === 'admin' && parts[1] === 'feedback') return t('feedback.inboxLead')
  if (head === 'admin') return t('admin.consoleLead')
  if (head === 'registry') return t('l.histMobileSub')
  if (head === 'start') return ''
  return user.className || 'ENSPY 4GI'
}

function pageAction(parts, t, unread, user) {
  const head = parts[0] || 'home'
  if (head === 'revise' && ['practice', 'exam'].includes(parts[1])) {
    return <button type="button" className="text-button" onClick={() => window.dispatchEvent(new CustomEvent('kam-quiz-leave', { detail: '/revise' }))}>{t('revise.quit')}</button>
  }
  if (head === 'revise' && ['short', 'calc', 'table', 'paper'].includes(parts[1])) return <span className="quiet">{t('b.report')}</span>
  if (head === 'reminders') return <span className="quiet">{t('l.skipTour')}</span>
  if (head === 'start') return <button type="button" className="text-button" onClick={() => { markTourDone(user.id); navigate('/home') }}>{t('l.skipTour')}</button>
  if (head === 'meetings') return <span className="chip">{t('b.officiel')}</span>
  if (head === 'announce' && !parts[1]) return <span className="chip warm">{t('l.stepChip')}</span>
  if (head === 'announce' && parts[1] === 'slots') return <span className="chip">{t('l.slotChip')}</span>
  if (head === 'announce' && parts[1] === 'overlap') return <span className="chip warm">{t('l.conflict')}</span>
  if (head === 'attendance') return <span className="chip dark-chip">{t('r.lock72Chip')}</span>
  if (head === 'registry') return <span className="chip ok">{t('admin.verified')}</span>
  if (head === 'revise' && parts[1] === 'exam') return <span className="chip ok">{t('b.offlineChip')}</span>
  if (head === 'revise' && parts[1] === 'results') return <span className="chip ok">{t('b.passed')}</span>
  if (head === 'revise' && parts[1] === 'errors') return <span className="chip ok">{t('b.autosync')}</span>
  if (head === 'agenda') return <a className="button" href="/announce" onClick={go('/announce')}>{t('agenda.addMeeting')}</a>
  if (head === 'inbox') return <button type="button" className="chip mark-all">{t('inbox.markAllShort')}</button>
  if (head === 'groups') return <a className="button" href="/groups" onClick={go('/groups')}>{t('groups.invite')}</a>
  if (head === 'admin' && parts[1] === 'settings') return <span className="chip dark-chip">{t('admin.adminChip')}</span>
  if (head === 'admin' && (parts[1] === 'places' || parts[1] === 'import')) return <span className="chip help-chip"><CircleHelp size={14} /> {t('admin.help')}</span>
  if (head === 'admin' && !parts[1]) return <a className="button admin-publish" href="/announce" onClick={go('/announce')}>{t('admin.publishShort')}</a>
  if (head === 'votes' && parts[1]) return <span className="chip">{t('r.settled')}</span>
  return null
}

function current(href, parts) {
  const name = href.slice(1)
  if (name === 'home') return parts.length === 0 || ['home', 'start'].includes(parts[0])
  if (name === 'groups') return ['groups', 'votes', 'more', 'changes'].includes(parts[0])
  if (name === 'agenda') return ['agenda', 'announce', 'meetings', 'attendance'].includes(parts[0])
  if (name === 'inbox') return ['inbox', 'hors-ligne', 'offline', 'install', 'reminders'].includes(parts[0])
  return parts[0] === name
}
