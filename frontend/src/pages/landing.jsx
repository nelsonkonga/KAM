import { useEffect, useRef } from 'react'
import { useI18n } from '../i18n.js'
import { promptInstall } from '../install.js'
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
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.95) node.classList.add('in')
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
          <div className="proof-row">
            <img src="/photos/avatar-01.webp" alt="" width="36" height="36" />
            <img src="/photos/avatar-02.webp" alt="" width="36" height="36" />
            <img src="/photos/avatar-03.webp" alt="" width="36" height="36" />
            <span>{t('landing.proofStudents')}</span>
          </div>
        </div>
        <div>
          <div className="hero-photo">
            <img src="/photos/landing-hero.webp" alt={t('photo.landingHero')} width="1400" height="900" fetchPriority="high" decoding="async" />
          </div>
          <div className="hero-side">
            <img src="/photos/landing-study.webp" alt={t('photo.landingStudy')} width="640" height="400" loading="lazy" decoding="async" />
            <img src="/photos/yaounde.webp" alt={t('photo.yaounde')} width="640" height="400" loading="lazy" decoding="async" />
          </div>
          <MascotBubble state="happy" kind="landing" size={72} />
        </div>
      </section>

      <section className="reveal">
        <p className="eyebrow">{t('landing.sectionKicker')}</p>
        <h2>{t('landing.rhythmTitle')}</h2>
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
          <img src="/photos/revise-exam.webp" alt={t('photo.reviseExam')} width="900" height="560" loading="lazy" decoding="async" />
          <div className="copy">
            <h2>{t('landing.practiceTitle')}</h2>
            <p>{t('landing.practiceBody')}</p>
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
          <img src="/photos/group-hero.webp" alt={t('photo.group')} width="900" height="560" loading="lazy" decoding="async" />
          <div className="copy">
            <h2>{t('landing.groupsTitle')}</h2>
            <p>{t('landing.groupsBody')}</p>
          </div>
        </article>
        <article className="card feature-card reveal">
          <img src="/photos/offline-hero.webp" alt={t('photo.offline')} width="900" height="560" loading="lazy" decoding="async" />
          <div className="copy">
            <h2>{t('landing.offlineTitle')}</h2>
            <p>{t('landing.offlineBody')}</p>
          </div>
        </article>
        <article className="card feature-card reveal">
          <img src="/photos/onboarding.webp" alt={t('photo.onboarding')} width="900" height="560" loading="lazy" decoding="async" />
          <div className="copy">
            <h2>{t('landing.returnsTitle')}</h2>
            <p>{t('landing.returnsBody')}</p>
          </div>
        </article>
      </section>

      <section className="card reveal">
        <p className="eyebrow">{t('landing.mathKicker')}</p>
        <h2>{t('landing.mathTitle')}</h2>
        <p>{t('landing.mathBody')}</p>
      </section>

      <section className="reveal">
        <p className="eyebrow">{t('landing.howKicker')}</p>
        <h2>{t('landing.howTitle')}</h2>
        <div className="steps">
          <div className="step"><b>1</b><div><strong>{t('landing.how1Title')}</strong><p>{t('landing.how1')}</p></div></div>
          <div className="step"><b>2</b><div><strong>{t('landing.how2Title')}</strong><p>{t('landing.how2')}</p></div></div>
          <div className="step"><b>3</b><div><strong>{t('landing.how3Title')}</strong><p>{t('landing.how3')}</p></div></div>
        </div>
      </section>

      <section className="reveal">
        <h2>{t('landing.campusTitle')}</h2>
        <div className="feature-stack">
          {[
            ['avatar-04.webp', 'landing.voice1Name', 'landing.voice1Role', 'landing.voice1'],
            ['avatar-07.webp', 'landing.voice2Name', 'landing.voice2Role', 'landing.voice2'],
            ['avatar-11.webp', 'landing.voice3Name', 'landing.voice3Role', 'landing.voice3'],
          ].map(([photo, name, role, quote]) => (
            <article key={name} className="card quote">
              <div className="proof-row">
                <img src={`/photos/${photo}`} alt="" width="44" height="44" />
                <span><strong>{t(name)}</strong><small>{t(role)}</small></span>
              </div>
              <p>{t(quote)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="reveal">
        <h2>{t('landing.faqTitle')}</h2>
        <div className="feature-stack">
          <article className="card"><strong>{t('landing.faq1q')}</strong><p>{t('landing.faq1a')}</p></article>
          <article className="card"><strong>{t('landing.faq2q')}</strong><p>{t('landing.faq2a')}</p></article>
          <article className="card"><strong>{t('landing.faq3q')}</strong><p>{t('landing.faq3a')}</p></article>
          <article className="card"><strong>{t('landing.faq4q')}</strong><p>{t('landing.faq4a')}</p></article>
        </div>
      </section>

      <section className="cta-dark reveal">
        <h2>{t('landing.bottomTitle')}</h2>
        <p>{t('landing.bottomBody')}</p>
        <div className="actions">
          <a className="button" href="/register" onClick={go('/register')}>{t('landing.ctaInvite')}</a>
          <a className="button ghost" href="/login" onClick={go('/login')}>{t('landing.ctaInstall')}</a>
        </div>
      </section>
      <footer className="landing-foot quiet">
        <span>{t('landing.foot')}</span>
        <a href="/login" onClick={go('/login')}>{t('landing.ctaLogin')}</a>
      </footer>
    </div>
  )
}
