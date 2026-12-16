/** Distinct Pexels photographs. Each key is a different file and credit. */

export const PHOTOS = {
  landingHero: {
    src: '/photos/landing-hero.webp',
    credit: 'Keira Burton',
    href: 'https://www.pexels.com/photo/6146978/',
    alt: 'photo.landingHero',
  },
  landingStudy: {
    src: '/photos/landing-study.webp',
    credit: 'Andrea Piacquadio',
    href: 'https://www.pexels.com/photo/3769021/',
    alt: 'photo.landingStudy',
  },
  landingMeet: {
    src: '/photos/landing-meet.webp',
    credit: 'Monstera Production',
    href: 'https://www.pexels.com/photo/9430879/',
    alt: 'photo.landingMeet',
  },
  homeRevise: {
    src: '/photos/home-campus.webp',
    credit: 'Emily Ranquist',
    href: 'https://www.pexels.com/photo/1454360/',
    alt: 'photo.homeRevise',
  },
  reviseExam: {
    src: '/photos/revise-exam.webp',
    credit: 'Kampus Production',
    href: 'https://www.pexels.com/photo/5940710/',
    alt: 'photo.reviseExam',
  },
  meetingGroup: {
    src: '/photos/meeting-group.webp',
    credit: 'fauxels',
    href: 'https://www.pexels.com/photo/3184339/',
    alt: 'photo.meetingGroup',
  },
  meetingCall: {
    src: '/photos/meeting-call.webp',
    credit: 'Christina Morillo',
    href: 'https://www.pexels.com/photo/1181361/',
    alt: 'photo.meetingCall',
  },
  libraryHero: {
    src: '/photos/library-hero.webp',
    credit: 'Pixabay',
    href: 'https://www.pexels.com/photo/256541/',
    alt: 'photo.library',
  },
  errorsHero: {
    src: '/photos/errors-hero.webp',
    credit: 'Jeswin Thomas',
    href: 'https://www.pexels.com/photo/4144923/',
    alt: 'photo.errors',
  },
  inboxHero: {
    src: '/photos/inbox-hero.webp',
    credit: 'Christina Morillo',
    href: 'https://www.pexels.com/photo/1181533/',
    alt: 'photo.inbox',
  },
}

function exposeShot(file, id, credit) {
  return {
    src: `/photos/${file}`,
    credit,
    href: `https://www.pexels.com/photo/${id}/`,
    alt: 'photo.expose',
  }
}

export const EXPOSE_PHOTOS = {
  'expose-auth0': exposeShot('expose-auth0.webp', 1181467, 'Christina Morillo'),
  'expose-freeradius': exposeShot('expose-freeradius.webp', 5483077, 'Tima Miroshnichenko'),
  'expose-gnmic': exposeShot('expose-gnmic.webp', 1181354, 'Christina Morillo'),
  'expose-grafana': exposeShot('expose-grafana.webp', 577585, 'Pixabay'),
  'expose-graylog': exposeShot('expose-graylog.webp', 546819, 'Pixabay'),
  'expose-keycloak': exposeShot('expose-keycloak.webp', 5380642, 'Tima Miroshnichenko'),
  'expose-munin': exposeShot('expose-munin.webp', 373543, 'Pixabay'),
  'expose-netdata': exposeShot('expose-netdata.webp', 1181298, 'Christina Morillo'),
  'expose-openldap': exposeShot('expose-openldap.webp', 1181244, 'Christina Morillo'),
  'expose-openvas': exposeShot('expose-openvas.webp', 5380664, 'Tima Miroshnichenko'),
  'expose-pfsense': exposeShot('expose-pfsense.webp', 1148820, 'The Koala'),
  'expose-prtg': exposeShot('expose-prtg.webp', 669615, 'Pixabay'),
  'expose-redborder': exposeShot('expose-redborder.webp', 442150, 'Pixabay'),
  'expose-snort': exposeShot('expose-snort.webp', 3861969, 'ThisIsEngineering'),
  'expose-suricata': exposeShot('expose-suricata.webp', 1181677, 'Pixabay'),
}

export const MEETING_THUMBS = ['meetingGroup', 'meetingCall', 'landingMeet']
