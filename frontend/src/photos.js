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

export const EXPOSE_PHOTOS = {
  'expose-auth0': exposeShot('expose-auth0.webp'),
  'expose-freeradius': exposeShot('expose-freeradius.webp'),
  'expose-gnmic': exposeShot('expose-gnmic.webp'),
  'expose-grafana': exposeShot('expose-grafana.webp'),
  'expose-graylog': exposeShot('expose-graylog.webp'),
  'expose-keycloak': exposeShot('expose-keycloak.webp'),
  'expose-munin': exposeShot('expose-munin.webp'),
  'expose-netdata': exposeShot('expose-netdata.webp'),
  'expose-openldap': exposeShot('expose-openldap.webp'),
  'expose-openvas': exposeShot('expose-openvas.webp'),
  'expose-pfsense': exposeShot('expose-pfsense.webp'),
  'expose-prtg': exposeShot('expose-prtg.webp'),
  'expose-redborder': exposeShot('expose-redborder.webp'),
  'expose-snort': exposeShot('expose-snort.webp'),
  'expose-suricata': exposeShot('expose-suricata.webp'),
}

export const MEETING_THUMBS = ['meetingGroup', 'meetingCall', 'landingMeet']
