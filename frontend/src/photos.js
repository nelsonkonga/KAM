export const PHOTOS = {
  landingHero: { src: '/photos/landing-hero.webp', alt: 'photo.landingHero' },
  landingStudy: { src: '/photos/landing-study.webp', alt: 'photo.landingStudy' },
  landingMeet: { src: '/photos/landing-meet.webp', alt: 'photo.landingMeet' },
  homeRevise: { src: '/photos/home-campus-sm.webp', srcSet: '/photos/home-campus-sm.webp 720w, /photos/home-campus.webp 1400w', sizes: '(max-width: 720px) 100vw, 720px', alt: 'photo.homeRevise' },
  reviseExam: { src: '/photos/revise-exam.webp', alt: 'photo.reviseExam' },
  meetingGroup: { src: '/photos/meeting-group.webp', alt: 'photo.meetingGroup' },
  meetingCall: { src: '/photos/meeting-call.webp', alt: 'photo.meetingCall' },
  libraryHero: { src: '/photos/library-hero.webp', alt: 'photo.library' },
  errorsHero: { src: '/photos/errors-hero.webp', alt: 'photo.errors' },
  inboxHero: { src: '/photos/inbox-hero.webp', alt: 'photo.inbox' },
  offlineHero: { src: '/photos/offline-hero.webp', alt: 'photo.offline' },
  agendaNext: { src: '/photos/agenda-next.webp', alt: 'photo.agendaNext' },
  agendaSport: { src: '/photos/agenda-sport.webp', alt: 'photo.agendaSport' },
  groupHero: { src: '/photos/group-hero.webp', alt: 'photo.group' },
  adminTeam: { src: '/photos/admin-team.webp', alt: 'photo.admin' },
  paperCopy: { src: '/photos/paper-copy.webp', alt: 'photo.paper' },
  yaounde: { src: '/photos/yaounde.webp', alt: 'photo.yaounde' },
  onboarding: { src: '/photos/onboarding.webp', alt: 'photo.onboarding' },
}

function exposeShot(file) {
  return { src: `/photos/${file}`, alt: 'photo.expose' }
}

const EXPOSE_SHOTS = {
  auth0: exposeShot('expose-auth0.webp'),
  freeradius: exposeShot('expose-freeradius.webp'),
  gnmic: exposeShot('expose-gnmic.webp'),
  grafana: exposeShot('expose-grafana.webp'),
  graylog: exposeShot('expose-graylog.webp'),
  keycloak: exposeShot('expose-keycloak.webp'),
  munin: exposeShot('expose-munin.webp'),
  netdata: exposeShot('expose-netdata.webp'),
  openldap: exposeShot('expose-openldap.webp'),
  openvas: exposeShot('expose-openvas.webp'),
  pfsense: exposeShot('expose-pfsense.webp'),
  prtg: exposeShot('expose-prtg.webp'),
  redborder: exposeShot('expose-redborder.webp'),
  snort: exposeShot('expose-snort.webp'),
  suricata: exposeShot('expose-suricata.webp'),
}

export const EXPOSE_PHOTOS = Object.fromEntries(
  Object.entries(EXPOSE_SHOTS).flatMap(([id, shot]) => [[id, shot], [`expose-${id}`, shot]]),
)

export const MEETING_THUMBS = ['meetingGroup', 'meetingCall', 'landingMeet']

export const AVATARS = Array.from({ length: 20 }, (_, i) => `/photos/avatar-${String(i + 1).padStart(2, '0')}.webp`)

export function avatarFor(id) {
  const n = Math.abs(Number(id) || 0)
  return AVATARS[n % AVATARS.length]
}

export const LANDING_GALLERY = [
  '/photos/afrique/campus_02.webp',
  '/photos/afrique/etudiants-numerique_02.webp',
  '/photos/afrique/yaounde-ville_02.webp',
  '/photos/afrique/developpeurs_01.webp',
  '/photos/afrique/bibliotheque_01.webp',
  '/photos/afrique/etudiants-cours_01.webp',
]

