const KEY = 'kam-feedback-v1'

function read() {
  try {
    const raw = localStorage.getItem(KEY)
    const data = raw ? JSON.parse(raw) : { items: [] }
    return Array.isArray(data.items) ? data : { items: [] }
  } catch {
    return { items: [] }
  }
}

function write(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

function uid() {
  return `fb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function listFeedback() {
  return read().items.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}

export function listMine(userId) {
  return listFeedback().filter((row) => row.userId === userId || (row.anonymous && row.ownerId === userId))
}

export function addFeedback(entry) {
  const data = read()
  const row = {
    id: uid(),
    kind: entry.kind || 'idea',
    message: String(entry.message || '').trim(),
    anonymous: Boolean(entry.anonymous),
    userId: entry.anonymous ? null : entry.userId,
    ownerId: entry.userId,
    author: entry.anonymous ? null : entry.author,
    photo: entry.photo || null,
    status: 'new',
    reply: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    source: entry.source || 'profile',
    itemId: entry.itemId || null,
    subjectId: entry.subjectId || null,
  }
  data.items.unshift(row)
  write(data)
  return row
}

export function updateFeedback(id, patch) {
  const data = read()
  data.items = data.items.map((row) => (row.id === id ? { ...row, ...patch, updatedAt: new Date().toISOString() } : row))
  write(data)
  return data.items.find((row) => row.id === id) || null
}

export function feedbackStats() {
  const items = listFeedback()
  const weekAgo = Date.now() - 7 * 86400000
  return {
    fresh: items.filter((row) => row.status === 'new').length,
    doing: items.filter((row) => row.status === 'doing').length,
    done: items.filter((row) => row.status === 'done' && new Date(row.updatedAt).getTime() >= weekAgo).length,
    total: items.length,
  }
}
