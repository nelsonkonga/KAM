export class ApiError extends Error {
  constructor(code, status, data) {
    super(code || 'ERREUR')
    this.code = code || 'ERREUR'
    this.status = status
    this.data = data
  }
}

function url(path) {
  return path
}

let csrfToken = ''

function readCookie(name) {
  for (const part of document.cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return ''
}

async function ensureCsrf() {
  if (csrfToken) return
  let response
  try {
    response = await fetch(url('/api/auth/csrf'), { credentials: 'include' })
  } catch {
    throw new ApiError('NETWORK', 0, null)
  }
  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }
  if (!response.ok) throw new ApiError('NETWORK', response.status, data)
  csrfToken = (data && data.token) || readCookie('XSRF-TOKEN')
  if (!csrfToken) throw new ApiError('NETWORK', response.status, data)
}

export async function api(path, options = {}) {
  const method = options.method || 'GET'
  if (method !== 'GET' && method !== 'HEAD') await ensureCsrf()
  const headers = { Accept: 'application/json' }
  let body
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  if (csrfToken && method !== 'GET' && method !== 'HEAD') headers['X-XSRF-TOKEN'] = csrfToken
  let response
  try {
    response = await fetch(url(path), { method, headers, body, credentials: 'include' })
  } catch {
    throw new ApiError('NETWORK', 0, null)
  }
  const fresh = readCookie('XSRF-TOKEN')
  if (fresh) csrfToken = fresh
  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { raw: text }
    }
  }
  if (!response.ok) {
    const code = data && data.code
    if (!code && response.status >= 500) throw new ApiError('NETWORK', response.status, data)
    throw new ApiError(code, response.status, data)
  }
  return data
}

export function clearCsrf() {
  csrfToken = ''
}

export async function logout() {
  await api('/api/auth/logout', { method: 'POST', body: {} })
  clearCsrf()
}
