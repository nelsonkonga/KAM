import { useEffect, useRef } from 'react'
import { useI18n } from '../i18n.js'
import { promptInstall } from '../install.js'
import { LANDING_GALLERY } from '../photos.js'
import { MascotBubble } from '../mascot.jsx'
import { go } from '../ui.jsx'

export function Landing() {
  const { t } = useI18n()
  const root = useRef(null)

  useEffect(() => {
    const nodes = root.current ? [...root.current.querySelectorAll('.reveal')] : []
    if (!nodes.length) return undefined
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) entry.target.classList.add('in')
      }
    }, { threshold: 0.16 })
    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.92) node.classList.add('in')
      io.observe(node)
    })
    return () => io.disconnect()
  }, [])

  return (
    <div className="landing" ref={root}>
      <section className="landing-hero reveal in">
        <div>
          <p className="eyebrow">{t('landing.kicker')}</p>
          <h1>{t('landing.title')}</h1>
          <p className="lead">{t('landing.lead')}</p>
          <div className="actions">
            <a className="button" href="/register" onClick={go('/register')}>{t('landing.ctaInvite')}</a>
            <a className="button ghost" href="/login" onClick={go('/login')}>{t('landing.ctaLogin')}</a>
          </div>
          <p>
            <button type="button" className="text-button" onClick={() => promptInstall()}>{t('landing.ctaInstall')}</button>
          </p>
        </div>
        <div>
          <div className="hero-photo">
            <img src="/photos/landing-hero.webp" alt={t('photo.landingHero')} width="1400" height="900" fetchPriority="high" decoding="async" />
          </div>
          <MascotBubble state="happy" kind="landing" size={78} />
        </div>
      </section>

      <section className="feature-stack" aria-label={t('landing.featureLabel')}>
        <article className="card feature-card reveal">
          <img src="/photos/landing-study.webp" alt={t('photo.landingStudy')} width="900" height="560" loading="lazy" decoding="async" />
          <div className="copy">
            <h2>{t('landing.reviseTitle')}</h2>
            <p>{t('landing.reviseBody')}</p>
          </div>
        </article>
        <article className="card feature-card reveal">
          <img src="/photos/landing-meet.webp" alt={t('photo.landingMeet')} width="900" height="560" loading="lazy" decoding="async" />
          <div className="copy">
            <h2>{t('landing.meetTitle')}</h2>
            <p>{t('landing.meetBody')}</p>
          </div>
        </article>
        <article className="card feature-card reveal">
          <img src="/photos/offline-hero.webp" alt={t('photo.offline')} width="900" height="560" loading="lazy" decoding="async" />
          <div className="copy">
            <h2>{t('landing.offlineTitle')}</h2>
            <p>{t('landing.offlineBody')}</p>
          </div>
        </article>
      </section>

      <section className="reveal">
        <h2>{t('landing.howTitle')}</h2>
        <div className="steps">
          <div className="step"><b>1</b><p>{t('landing.how1')}</p></div>
          <div className="step"><b>2</b><p>{t('landing.how2')}</p></div>
          <div className="step"><b>3</b><p>{t('landing.how3')}</p></div>
        </div>
      </section>

      <section className="quote reveal">
        <p>{t('landing.quote')}</p>
        <strong>{t('landing.quoteWho')}</strong>
      </section>

      <section className="gallery reveal" aria-hidden="true">
        {LANDING_GALLERY.map((src) => (
          <img key={src} src={src} alt="" width="400" height="400" loading="lazy" decoding="async" />
        ))}
      </section>

      <section className="cta-dark reveal">
        <h2>{t('landing.bottomTitle')}</h2>
        <p>{t('landing.bottomBody')}</p>
        <a className="button" href="/register" onClick={go('/register')}>{t('landing.ctaInvite')}</a>
      </section>
      <p className="quiet">{t('landing.foot')}</p>
    </div>
  )
}
