export const PHOTOS = {
  landingHero: { src: '/photos/landing-hero.webp', alt: 'photo.landingHero' },
  landingStudy: { src: '/photos/landing-study.webp', alt: 'photo.landingStudy' },
  landingMeet: { src: '/photos/landing-meet.webp', alt: 'photo.landingMeet' },
  homeRevise: { src: '/photos/home-campus.webp', alt: 'photo.homeRevise' },
  reviseExam: { src: '/photos/revise-exam.webp', alt: 'photo.reviseExam' },
  meetingGroup: { src: '/photos/meeting-group.webp', alt: 'photo.meetingGroup' },
  meetingCall: { src: '/photos/meeting-call.webp', alt: 'photo.meetingCall' },
  libraryHero: { src: '/photos/library-hero.webp', alt: 'photo.library' },
  errorsHero: { src: '/photos/errors-hero.webp', alt: 'photo.errors' },
  inboxHero: { src: '/photos/inbox-hero.webp', alt: 'photo.inbox' },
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
