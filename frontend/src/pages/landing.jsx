import { useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Photo } from '../ui.jsx'

export function Landing() {
  const { t } = useI18n()
  return (
    <div className="landing rise">
      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow"><span className="eyebrow-dot" />{t('landing.kicker')}</p>
          <h1>{t('landing.title')}</h1>
          <p className="lead">{t('landing.lead')}</p>
          <div className="actions landing-actions">
            <a className="button" href="/register" onClick={go('/register')}>{t('landing.ctaRegister')} <span aria-hidden="true">→</span></a>
            <a className="button ghost" href="/login" onClick={go('/login')}>{t('landing.ctaLogin')}</a>
          </div>
          <div className="landing-proof" aria-label={t('landing.proofLabel')}>
            <span><b>✓</b> {t('landing.proofCoordination')}</span>
            <span><b>✓</b> {t('landing.proofRevision')}</span>
            <span><b>✓</b> {t('landing.proofOffline')}</span>
          </div>
        </div>
        <div className="landing-visual">
          <Photo name="landingHero" caption={false} className="landing-main-photo" />
          <div className="landing-image-note"><span className="note-icon">✦</span><span><strong>{t('landing.imageNoteTitle')}</strong><small>{t('landing.imageNoteBody')}</small></span></div>
        </div>
      </section>

      <section className="landing-intro">
        <div>
          <p className="eyebrow">{t('landing.sectionKicker')}</p>
          <h2>{t('landing.sectionTitle1')}<br /><span>{t('landing.sectionTitle2')}</span></h2>
        </div>
        <p>{t('landing.sectionBody')}</p>
      </section>

      <section className="landing-features" aria-label={t('landing.featureLabel')}>
        <article className="feature-card">
          <div className="feature-icon feature-indigo" aria-hidden="true">◷</div>
          <p className="eyebrow">{t('landing.feature1Kicker')}</p>
          <h2>{t('landing.meetTitle')}</h2>
          <p>{t('landing.meetBody')}</p>
          <a href="/register" onClick={go('/register')}>{t('landing.feature1Cta')} <span aria-hidden="true">→</span></a>
          <Photo name="landingMeet" caption={false} className="feature-photo" />
        </article>
        <article className="feature-card">
          <div className="feature-icon feature-teal" aria-hidden="true">✳</div>
          <p className="eyebrow">{t('landing.feature2Kicker')}</p>
          <h2>{t('landing.reviseTitle')}</h2>
          <p>{t('landing.reviseBody')}</p>
          <a href="/register" onClick={go('/register')}>{t('landing.feature2Cta')} <span aria-hidden="true">→</span></a>
          <Photo name="landingStudy" caption={false} className="feature-photo" />
        </article>
      </section>

      <section className="landing-bottom-cta">
        <div><p className="eyebrow">{t('landing.bottomKicker')}</p><h2>{t('landing.bottomTitle')}</h2><p>{t('landing.bottomBody')}</p></div>
        <a className="button light-button" href="/register" onClick={go('/register')}>{t('landing.ctaRegister')} <span aria-hidden="true">→</span></a>
      </section>
      <p className="landing-foot quiet">{t('landing.foot')}</p>
    </div>
  )
}

function go(path) {
  return (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    navigate(path)
  }
}
