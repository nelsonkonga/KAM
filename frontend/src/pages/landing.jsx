import { useI18n } from '../i18n.js'
import { BrandMark, go } from '../ui.jsx'
import { MathText } from '../screens/Math.jsx'

export function Landing() {
  const { t } = useI18n()
  return (
    <section className="landing">
      <div className="mobile-only landing-mobile">
        <img src="/photos/afrique/campus_02.webp" alt="" />
        <span className="chip">{t('land.chip')}</span>
        <h1>{t('land.mobileTitle')}</h1>
        <p>{t('land.mobileLead')}</p>
        <a className="button block" href="/register" onClick={go('/register')}>{t('land.invite')}</a>
        <a className="button ghost block" href="/install" onClick={go('/install')}>{t('land.install')}</a>
        <article className="card land-photo">
          <img src="/photos/afrique/bibliotheque_01.webp" alt="" />
          <div><strong>{t('land.rev')}</strong><p className="quiet">{t('land.revd')}</p></div>
        </article>
        <article className="card land-photo">
          <img src="/photos/afrique/pexels_new_study_student_32719717.webp" alt="" />
          <div><strong>{t('land.ag')}</strong><p className="quiet">{t('land.agd')}</p></div>
        </article>
        <article className="card land-photo">
          <img src="/photos/afrique/pexels_new_classroom_5311457.webp" alt="" />
          <div><strong>{t('land.off')}</strong><p className="quiet">{t('land.offd')}</p></div>
        </article>
        <h2>{t('land.steps')}</h2>
        <p>{t('land.st1')}</p>
        <p>{t('land.st2')}</p>
        <p>{t('land.st3')}</p>
        <article className="card quote-row">
          <img src="/photos/afrique/developpeurs_04.webp" alt="" />
          <div>
            <strong>{t('land.quoteWho')}</strong>
            <p>{t('land.quote')}</p>
          </div>
        </article>
        <article className="card dark-card">
          <h2><BrandMark size={22} /> {t('land.ready')}</h2>
          <p>{t('land.free')}</p>
          <a className="button block" href="/register" onClick={go('/register')}>{t('land.invite')}</a>
        </article>
        <p className="quiet center">{t('land.foot')}</p>
      </div>
      <div className="desktop-only landing-desk">
        <div className="landing-hero">
          <div>
            <span className="chip">{t('land.deskChip')}</span>
            <h1>{t('land.deskTitle')}</h1>
            <p>{t('land.deskLead')}</p>
            <div className="actions">
              <a className="button" href="/register" onClick={go('/register')}>{t('land.invite')}</a>
              <a className="button ghost" href="/install" onClick={go('/install')}>{t('land.install')}</a>
            </div>
            <p className="quiet">{t('land.proof')}</p>
          </div>
          <div className="hero-photos">
            <img src="/photos/afrique/campus_02.webp" alt="" />
            <img src="/photos/afrique/etudiant-etude_03.webp" alt="" />
            <img src="/photos/afrique/yaounde-ville_02.webp" alt="" />
          </div>
        </div>
        <p className="caps">{t('land.featKicker')}</p>
        <h2>{t('land.featTitle')}</h2>
        <div className="feat-grid">
          {[
            ['land.f1', 'land.f1d', '/photos/afrique/developpeurs_01.webp'],
            ['land.f2', 'land.f2d', '/photos/afrique/etudiant-etude_01.webp'],
            ['land.f3', 'land.f3d', '/photos/afrique/pexels_new_study_student_32719717.webp'],
            ['land.f4', 'land.f4d', ''],
            ['land.f5', 'land.f5d', ''],
            ['land.f6', 'land.f6d', ''],
          ].map(([title, lead, src]) => (
            <article key={title} className="card feature-card">
              {src ? <img src={src} alt="" /> : null}
              <div className="copy">
                <strong>{t(title)}</strong>
                <p className="quiet">{t(lead)}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="formula-strip">
          <div>
            <p className="caps">{t('land.subjKicker')}</p>
            <h2>{t('land.subjTitle')}</h2>
            <p>{t('land.subjLead')}</p>
          </div>
          <p className="note accent"><MathText text={t('land.formula')} /></p>
        </div>
        <p className="caps">{t('land.howKicker')}</p>
        <h2>{t('land.howTitle')}</h2>
        <div className="feat-grid three">
          {[
            ['land.how1', 'land.how1d'],
            ['land.how2', 'land.how2d'],
            ['land.how3', 'land.how3d'],
          ].map(([title, lead]) => (
            <article key={title} className="card">
              <strong>{t(title)}</strong>
              <p className="quiet">{t(lead)}</p>
            </article>
          ))}
        </div>
        <p className="caps">{t('land.voiceKicker')}</p>
        <h2>{t('land.voiceTitle')}</h2>
        <div className="feat-grid three">
          {[
            ['land.v1', 'land.v1r', 'land.v1q', '/photos/afrique/developpeurs_04.webp'],
            ['land.v2', 'land.v2r', 'land.v2q', '/photos/afrique/amina_headwrap.webp'],
            ['land.v3', 'land.v3r', 'land.v3q', '/photos/afrique/avatar_16.webp'],
          ].map(([name, role, quote, src]) => (
            <article key={name} className="card voice-card">
              <img src={src} alt="" />
              <div>
                <strong>{t(name)}</strong>
                <p className="quiet">{t(role)}</p>
                <p>{t(quote)}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="caps">{t('land.faqKicker')}</p>
        <h2>{t('land.faqTitle')}</h2>
        <div className="faq-list">
          {[
            ['land.faq1', 'land.faq1d'],
            ['land.faq2', 'land.faq2d'],
            ['land.faq3', 'land.faq3d'],
            ['land.faq4', 'land.faq4d'],
          ].map(([q, a]) => (
            <article key={q} className="card">
              <strong>{t(q)}</strong>
              <p className="quiet">{t(a)}</p>
            </article>
          ))}
        </div>
        <article className="card dark-card landing-cta">
          <h2><BrandMark size={28} /> {t('land.readyDesk')}</h2>
          <p>{t('land.readyBody')}</p>
          <div className="actions">
            <a className="button" href="/register" onClick={go('/register')}>{t('land.invite')}</a>
            <a className="button ghost" href="/install" onClick={go('/install')}>{t('land.ctaInstall')}</a>
          </div>
        </article>
        <p className="quiet center">{t('land.foot')}</p>
        <p className="quiet center">{t('land.footLinks')}</p>
      </div>
    </section>
  )
}
