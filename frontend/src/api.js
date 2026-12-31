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
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  try {
    response = await fetch(url('/api/auth/csrf'), { credentials: 'include', signal: controller.signal })
  } catch {
    throw new ApiError('NETWORK', 0, null)
  } finally {
    clearTimeout(timer)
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
  try {
    return await apiOnce(path, options)
  } catch (error) {
    if (error.code !== 'NETWORK' || options.retried) throw error
    await new Promise((resolve) => setTimeout(resolve, 1200))
    return apiOnce(path, { ...options, retried: true })
  }
}

async function apiOnce(path, options = {}) {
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
  const controller = new AbortController()
  const authCall = path.startsWith('/api/auth/') || path === '/api/me'
  const timer = setTimeout(() => controller.abort(), options.timeout || (authCall ? 30000 : 15000))
  try {
    response = await fetch(url(path), { method, headers, body, credentials: 'include', signal: controller.signal })
  } catch {
    throw new ApiError('NETWORK', 0, null)
  } finally {
    clearTimeout(timer)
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
