import { logout } from '../api.js'
import { useI18n } from '../i18n.js'
import { navigate } from '../nav.js'
import { Button, Photo } from '../ui.jsx'

export function More({ user, onUser }) {
  const { t } = useI18n()
  const links = [
    ['/groups', t('nav.groups'), t('more.groupsBody'), 'meetingGroup'],
    ['/votes', t('nav.votes'), t('more.votesBody'), 'landingMeet'],
    ['/registry', t('nav.registry'), t('more.registryBody'), 'meetingCall'],
    ['/settings', t('nav.settings'), t('more.settingsBody'), 'landingStudy'],
  ]
  if (user.admin) links.unshift(['/admin', t('nav.admin'), t('more.adminBody'), 'homeRevise'])
  return (
    <section className="more-page rise">
      <div className="page-hero">
        <Photo name="landingHero" caption={false} className="page-hero-photo" />
        <div className="page-intro">
          <p className="eyebrow">{t('more.kicker')}</p>
          <h1>{t('nav.more')}</h1>
          <p className="quiet">{t('more.intro')}</p>
        </div>
      </div>
      <ul className="cards more-cards">
        {links.map(([href, label, description, photo]) => (
          <li key={href}>
            <a href={href} onClick={(event) => { event.preventDefault(); navigate(href) }}>
              <Photo name={photo} caption={false} className="more-photo" />
              <strong>{label}</strong>
              <span>{description}</span>
              <em aria-hidden="true">→</em>
            </a>
          </li>
        ))}
      </ul>
      <div className="actions session-bar">
        <Button
          type="button"
          variant="danger"
          onClick={async () => {
            try {
              await logout()
            } finally {
              onUser(null)
              navigate('/login')
            }
          }}
        >
          {t('nav.logout')}
        </Button>
      </div>
    </section>
  )
}
