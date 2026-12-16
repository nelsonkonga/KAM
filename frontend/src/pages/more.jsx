import { useI18n } from '../i18n.js'
import { navigate } from '../nav.js'

export function More({ user }) {
  const { t } = useI18n()
  const links = [
    ['/groups', t('nav.groups'), t('more.groupsBody'), '◎'],
    ['/votes', t('nav.votes'), t('more.votesBody'), '◉'],
    ['/registry', t('nav.registry'), t('more.registryBody'), '▤'],
    ['/settings', t('nav.settings'), t('more.settingsBody'), '⚙'],
  ]
  if (user.admin) links.unshift(['/admin', t('nav.admin'), t('more.adminBody'), '⌘'])
  return (
    <section className="more-page rise">
      <div className="page-intro">
        <p className="eyebrow">{t('more.kicker')}</p>
        <h1>{t('nav.more')}</h1>
        <p className="quiet">{t('more.intro')}</p>
      </div>
      <ul className="cards more-cards">
        {links.map(([href, label, description, icon]) => (
          <li key={href}>
            <a href={href} onClick={(event) => { event.preventDefault(); navigate(href) }}>
              <span className="more-icon" aria-hidden="true">{icon}</span>
              <strong>{label}</strong>
              <span>{description}</span>
              <em aria-hidden="true">→</em>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
