import { api } from '../../api.js'
import { idbAll, idbDelete, idbGet, idbSet, uuid } from './idb.js'

export async function enqueueEvent(event) {
  const row = {
    ...event,
    client_event_id: event.client_event_id || uuid(),
    client_at: event.client_at || new Date().toISOString(),
  }
  await idbSet('queue', null, row)
  await idbSet('events', null, { ...row, id: `local-${row.client_event_id}` })
  return row
}

export async function flushSync(subjectId) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { sent: 0, received: 0 }
  const queued = (await idbAll('queue')).filter((row) => row.subject_id === subjectId)
  const cursor = (await idbGet('meta', `cursor-${subjectId}`)) || 0
  try {
    const reply = await api('/api/revise/sync', {
      method: 'POST',
      body: { subjectId, cursor, events: queued },
    })
    for (const row of queued) await idbDelete('queue', row.client_event_id)
    const existing = await idbAll('events')
    const byId = new Map(existing.filter((e) => e.subject_id === subjectId).map((e) => [e.id, e]))
    for (const event of reply.events || []) {
      byId.set(event.id, event)
      if (event.client_event_id) byId.delete(`local-${event.client_event_id}`)
    }
    const kept = new Set([...byId.values()].map((event) => event.id))
    for (const event of existing.filter((e) => e.subject_id === subjectId)) {
      if (!kept.has(event.id)) await idbDelete('events', event.id)
    }
    for (const event of byId.values()) await idbSet('events', event.id, event)
    await idbSet('meta', `cursor-${subjectId}`, reply.cursor)
    return { sent: queued.length, received: (reply.events || []).length }
  } catch {
    return { sent: 0, received: 0, queued: queued.length }
  }
}

export async function localEvents(subjectId) {
  const stored = (await idbAll('events')).filter((e) => e.subject_id === subjectId)
  const seen = new Set(stored.map((event) => event.client_event_id).filter(Boolean))
  const queued = (await idbAll('queue')).filter((e) => e.subject_id === subjectId && !seen.has(e.client_event_id))
  return [...stored, ...queued].sort((a, b) => String(a.client_at).localeCompare(String(b.client_at)))
}

export async function savePack(subject) {
  await idbSet('packs', subject.id, subject)
  await idbSet('meta', 'active-subject', subject.id)
}

export async function activePack() {
  const id = await idbGet('meta', 'active-subject')
  if (id == null) return null
  return idbGet('packs', id)
}

export async function cacheUser(user) {
  await idbSet('meta', 'user', user)
}

export async function cachedUser() {
  return idbGet('meta', 'user')
}
