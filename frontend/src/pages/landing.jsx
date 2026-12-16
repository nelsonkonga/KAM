import { useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Photo } from '../ui.jsx'

export function Landing() {
  const { t } = useI18n()
  return (
    <div className="landing rise">
      <section className="landing-hero">
        <div>
          <p className="eyebrow">{t('landing.kicker')}</p>
          <h1>{t('landing.title')}</h1>
          <p className="lead">{t('landing.lead')}</p>
          <div className="actions">
            <a className="button" href="/register" onClick={go('/register')}>{t('landing.ctaRegister')}</a>
            <a className="button ghost" href="/login" onClick={go('/login')}>{t('landing.ctaLogin')}</a>
          </div>
        </div>
        <Photo name="landingHero" />
      </section>
      <section className="landing-grid">
        <article className="panel">
          <Photo name="landingMeet" />
          <h2>{t('landing.meetTitle')}</h2>
          <p>{t('landing.meetBody')}</p>
        </article>
        <article className="panel">
          <Photo name="landingStudy" />
          <h2>{t('landing.reviseTitle')}</h2>
          <p>{t('landing.reviseBody')}</p>
        </article>
      </section>
      <p className="quiet">{t('landing.foot')}</p>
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
