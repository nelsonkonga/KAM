import { ArrowRight } from 'lucide-react'
import { useI18n } from '../i18n.js'
import { go } from '../ui.jsx'

export function Landing() {
  const { t } = useI18n()
  return (
    <div className="landing board">
      <div className="mobile-only">
        <img className="meet-photo" src="/photos/landing-hero.webp" alt="" />
        <span className="chip warm">{t('land.chip')}</span>
        <h1>{t('land.mobileTitle')}</h1>
        <p>{t('land.mobileLead')}</p>
        <a className="button block" href="/register" onClick={go('/register')}>{t('land.invite')}</a>
        <a className="button ghost block" href="/install" onClick={go('/install')}>{t('land.install')}</a>
        <article className="card"><img className="meet-photo" src="/photos/library-hero.webp" alt="" /><strong>{t('land.rev')}</strong><p className="quiet">{t('land.revd')}</p></article>
        <article className="card"><img className="meet-photo" src="/photos/landing-meet.webp" alt="" /><strong>{t('land.ag')}</strong><p className="quiet">{t('land.agd')}</p></article>
        <article className="card"><img className="meet-photo" src="/photos/landing-study.webp" alt="" /><strong>{t('land.off')}</strong><p className="quiet">{t('land.offd')}</p></article>
        <h2>{t('land.steps')}</h2>
        <article className="card"><p>{t('land.st1')}</p><p>{t('land.st2')}</p><p>{t('land.st3')}</p></article>
        <article className="card"><strong>{t('land.quoteWho')}</strong><p>{t('land.quote')}</p></article>
        <article className="jhero"><strong>{t('land.ready')}</strong><p>{t('land.free')}</p><a className="button" href="/register" onClick={go('/register')}>{t('land.invite')}</a></article>
        <p className="center quiet">{t('land.foot')}</p>
      </div>
      <div className="desktop-only">
        <section className="landing-hero">
          <div>
            <span className="chip warm">{t('land.deskChip')}</span>
            <h1>{t('land.deskTitle')}</h1>
            <p>{t('land.deskLead')}</p>
            <a className="button" href="/register" onClick={go('/register')}>{t('land.invite')}<ArrowRight size={16} /></a>
            <p>{t('land.install')}</p>
            <p className="quiet">{t('land.proof')}</p>
          </div>
          <div>
            <img className="meet-photo" src="/photos/landing-hero.webp" alt="" />
            <div className="home-pair">
              <img className="meet-photo" src="/photos/landing-study.webp" alt="" />
              <img className="meet-photo" src="/photos/yaounde.webp" alt="" />
            </div>
          </div>
        </section>
        <p className="caps">{t('land.featKicker')}</p>
        <h2>{t('land.featTitle')}</h2>
        <div className="bento3">
          <article className="card"><img className="meet-photo" src="/photos/admin-team.webp" alt="" /><strong>{t('land.f1')}</strong><p>{t('land.f1d')}</p></article>
          <article className="card"><strong>{t('land.f2')}</strong><p>{t('land.f2d')}</p></article>
          <article className="card"><img className="meet-photo" src="/photos/landing-meet.webp" alt="" /><strong>{t('land.f3')}</strong><p>{t('land.f3d')}</p></article>
          <article className="card"><strong>{t('land.f4')}</strong><p>{t('land.f4d')}</p></article>
          <article className="card"><strong>{t('land.f5')}</strong><p>{t('land.f5d')}</p></article>
          <article className="card"><strong>{t('land.f6')}</strong><p>{t('land.f6d')}</p></article>
        </div>
        <article className="jhero"><strong>{t('land.readyDesk')}</strong><p>{t('land.readyBody')}</p><a className="button" href="/register" onClick={go('/register')}>{t('land.invite')}</a></article>
        <p>{t('land.foot')}</p>
      </div>
    </div>
  )
}
