const FIELD_KEYS = {
  fullName: 'auth.fullName',
  email: 'auth.email',
  password: 'auth.password',
  current: 'settings.current',
  next: 'settings.next',
  className: 'auth.className',
  inviteCode: 'auth.inviteCode',
  matricule: 'auth.matricule',
  phone: 'auth.phone',
  token: 'auth.token',
  language: 'settings.language',
  file: 'admin.import',
  question: 'votes.question',
  options: 'votes.options',
  groupId: 'votes.group',
  vgroup: 'votes.group',
  duration: 'announce.duration',
}

export function fieldKey(name) {
  return FIELD_KEYS[name] || `field.${name}`
}

export function fieldErrorsFromApi(error) {
  if (!error) return {}
  const fields = Array.isArray(error.data?.fields) ? error.data.fields : []
  const reasons = error.data?.reasons && typeof error.data.reasons === 'object' ? error.data.reasons : {}
  const out = {}
  for (const name of fields) out[name] = reasons[name] || 'invalid'
  return out
}

export function looksLikeEmail(value) {
  const email = String(value || '').trim()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200
}

export function digitsPhone(value) {
  let digits = String(value || '').replace(/[^0-9+]/g, '')
  if (digits.startsWith('00')) digits = `+${digits.slice(2)}`
  if (!digits.startsWith('+')) digits = `+${digits.replaceAll('+', '')}`
  return digits
}

export function validateRegister(form, { joinOnly }) {
  const reasons = {}
  const name = String(form.fullName || '').trim()
  if (!name) reasons.fullName = 'required'
  else if (name.length > 200) reasons.fullName = 'tooLong'
  const matricule = String(form.matricule || '').trim()
  if (!matricule) reasons.matricule = 'required'
  else if (matricule.length < 2 || matricule.length > 32) reasons.matricule = 'matricule'
  const phone = String(form.phone || '').trim()
  if (!phone) reasons.phone = 'required'
  else if (!digitsPhone(phone).match(/^\+[1-9][0-9]{7,14}$/)) reasons.phone = 'phone'
  const email = String(form.email || '').trim().toLowerCase()
  if (!email) reasons.email = 'required'
  else if (!looksLikeEmail(email)) reasons.email = 'email'
  const password = String(form.password || '')
  if (!password) reasons.password = 'required'
  else if (password.length < 12) reasons.password = 'password'
  else if (password.length > 200) reasons.password = 'tooLong'
  if (joinOnly) {
    if (!String(form.inviteCode || '').trim()) reasons.inviteCode = 'required'
  } else if (!String(form.className || '').trim()) {
    reasons.className = 'required'
  }
  return reasons
}

export function validateLogin(form) {
  const reasons = {}
  const email = String(form.email || '').trim()
  if (!email) reasons.email = 'required'
  else if (!looksLikeEmail(email)) reasons.email = 'email'
  if (!String(form.password || '')) reasons.password = 'required'
  return reasons
}

export function firstField(reasons) {
  return Object.keys(reasons)[0] || null
}

export function mergeServerErrors(local, error) {
  return { ...local, ...fieldErrorsFromApi(error) }
}
