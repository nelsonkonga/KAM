import { useEffect } from 'react'
import { useI18n } from '../i18n.js'
import { BrandMark, go } from '../ui.jsx'
import { MathText } from '../screens/Math.jsx'

function LandImg({ src, alt = '', width, height, eager = false, className = '' }) {
  const base = src.replace(/\.webp$/, '')
  return (
    <img
      className={`land-img ${className}`.trim()}
      src={src}
      srcSet={`${base}-480.webp 480w, ${base}-960.webp 960w, ${src} 1400w`}
      sizes="(max-width: 720px) 92vw, 46vw"
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}

export function Landing() {
  const { t } = useI18n()
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return undefined
    const nodes = [document.getElementById(id), document.getElementById(`${id}-mobile`)].filter(Boolean)
    const node = nodes.find((item) => item.offsetParent !== null) || nodes[0]
    if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return undefined
  }, [])
  return (
    <section className="landing">
      <div className="mobile-only landing-mobile">
        <LandImg src="/photos/afrique/campus_02.webp" width={780} height={520} eager />
        <span className="chip">{t('land.chip')}</span>
        <h1>{t('land.mobileTitle')}</h1>
        <p>{t('land.mobileLead')}</p>
        <a className="button block" href="/register" onClick={go('/register')}>{t('land.invite')}</a>
        <a className="button ghost block" href="/login" onClick={go('/login')}>{t('land.login')}</a>
        <a className="button ghost block" href="/install" onClick={go('/install')}>{t('land.install')}</a>
        <article className="card land-photo" id="reviser-mobile">
          <LandImg src="/photos/afrique/bibliotheque_01.webp" width={640} height={420} />
          <div><strong>{t('land.rev')}</strong><p className="quiet">{t('land.revd')}</p></div>
        </article>
        <article className="card land-photo" id="agenda-mobile">
          <LandImg src="/photos/afrique/pexels_new_study_student_32719717.webp" width={640} height={420} />
          <div><strong>{t('land.ag')}</strong><p className="quiet">{t('land.agd')}</p></div>
        </article>
        <article className="card land-photo">
          <LandImg src="/photos/afrique/pexels_new_classroom_5311457.webp" width={640} height={420} />
          <div><strong>{t('land.off')}</strong><p className="quiet">{t('land.offd')}</p></div>
        </article>
        <h2 id="exercices-mobile">{t('land.steps')}</h2>
        <p>{t('land.st1')}</p>
        <p>{t('land.st2')}</p>
        <p>{t('land.st3')}</p>
        <article className="card quote-row" id="groupes-mobile">
          <LandImg src="/photos/afrique/developpeurs_04.webp" width={160} height={160} />
          <div>
            <strong>{t('land.quoteWho')}</strong>
            <p>{t('land.quote')}</p>
          </div>
        </article>
        <article className="card dark-card" id="questions-mobile">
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
            <LandImg src="/photos/afrique/campus_02.webp" width={640} height={800} eager />
            <LandImg src="/photos/afrique/etudiant-etude_03.webp" width={420} height={320} eager />
            <LandImg src="/photos/afrique/yaounde-ville_02.webp" width={420} height={320} eager />
          </div>
        </div>
        <p className="caps" id="reviser">{t('land.featKicker')}</p>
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
            <article key={title} className="card feature-card" id={title === 'land.f2' ? 'exercices' : title === 'land.f3' ? 'agenda' : title === 'land.f4' ? 'groupes' : undefined}>
              {src ? <LandImg src={src} width={640} height={360} /> : null}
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
        <p className="quiet">{t('land.voiceNote')}</p>
        <div className="feat-grid three">
          {[
            ['land.v1', 'land.v1r', 'land.v1q', '/photos/afrique/developpeurs_04.webp'],
            ['land.v2', 'land.v2r', 'land.v2q', '/photos/afrique/amina_headwrap.webp'],
            ['land.v3', 'land.v3r', 'land.v3q', '/photos/afrique/avatar_16.webp'],
          ].map(([name, role, quote, src]) => (
            <article key={name} className="card voice-card">
              <LandImg src={src} width={160} height={160} />
              <div>
                <strong>{t(name)}</strong>
                <p className="quiet">{t(role)}</p>
                <p>{t(quote)}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="caps" id="questions">{t('land.faqKicker')}</p>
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
        <p className="quiet center land-foot-links">
          <a href="/revise" onClick={go('/revise')}>{t('land.navRev')}</a>
          <a href="/agenda" onClick={go('/agenda')}>{t('land.navAg')}</a>
          <a href="/groups" onClick={go('/groups')}>{t('land.navGr')}</a>
          <a href="/feedback" onClick={go('/feedback')}>{t('land.footOpinion')}</a>
          <a href="#questions">{t('land.footHelp')}</a>
        </p>
      </div>
    </section>
  )
}
