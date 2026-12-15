import { useI18n } from '../i18n.js'
import { navigate } from '../nav.js'

export function More({ user }) {
  const { t } = useI18n()
  const links = [
    ['/groups', t('nav.groups')],
    ['/votes', t('nav.votes')],
    ['/registry', t('nav.registry')],
    ['/settings', t('nav.settings')],
  ]
  if (user.admin) links.unshift(['/admin', t('nav.admin')])
  return (
    <section className="narrow rise">
      <h1>{t('nav.more')}</h1>
      <ul className="cards">
        {links.map(([href, label]) => (
          <li key={href}><a href={href} onClick={(event) => { event.preventDefault(); navigate(href) }}>{label}</a></li>
        ))}
      </ul>
    </section>
  )
}
