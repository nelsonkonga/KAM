import { api } from '../../api.js'
import { idbAll, idbDelete, idbGet, idbSet, uuid } from './idb.js'

export async function enqueueEvent(event) {
  const row = {
    ...event,
    client_event_id: event.client_event_id || uuid(),
    client_at: event.client_at || new Date().toISOString(),
  }
  const local = { ...row, id: `local-${row.client_event_id}` }
  const previous = recalledEvents(row.subject_id)
  rememberEvents(row.subject_id, [...previous.filter((event) => event.client_event_id !== row.client_event_id), local])
  await idbSet('queue', null, row)
  await idbSet('events', null, local)
  return local
}

export async function flushSync(subjectId) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { sent: 0, received: 0 }
  const queued = (await idbAll('queue')).filter((row) => sameSubject(row.subject_id, subjectId))
  const local = (await idbAll('events')).filter((row) => sameSubject(row.subject_id, subjectId))
  let cursor = (await idbGet('meta', `cursor-${subjectId}`)) || 0
  if (local.length === 0) cursor = 0
  try {
    const reply = await api('/api/revise/sync', {
      method: 'POST',
      body: { subjectId, cursor, events: queued },
    })
    const existing = await idbAll('events')
    const byId = new Map(existing.filter((e) => sameSubject(e.subject_id, subjectId)).map((e) => [String(e.id), e]))
    for (const raw of reply.events || []) {
      const event = normalizeEvent(raw, subjectId)
      if (event.id == null) continue
      byId.set(String(event.id), event)
      if (event.client_event_id) byId.delete(`local-${event.client_event_id}`)
    }
    for (const event of byId.values()) await idbSet('events', null, event)
    const kept = new Set([...byId.values()].map((event) => String(event.id)))
    for (const event of existing.filter((e) => sameSubject(e.subject_id, subjectId))) {
      if (!kept.has(String(event.id))) await idbDelete('events', event.id)
    }
    for (const row of queued) await idbDelete('queue', row.client_event_id)
    if (reply.cursor != null) await idbSet('meta', `cursor-${subjectId}`, reply.cursor)
    rememberEvents(subjectId, [...byId.values()])
    return { sent: queued.length, received: (reply.events || []).length }
  } catch {
    return { sent: 0, received: 0, queued: queued.length }
  }
}

function sameSubject(value, subjectId) {
  return String(value) === String(subjectId)
}

function normalizeEvent(event, subjectId) {
  return {
    ...event,
    id: event.id,
    subject_id: event.subject_id ?? event.subjectId ?? subjectId,
    item_id: event.item_id ?? event.itemId,
    client_event_id: event.client_event_id ?? event.clientEventId,
    client_at: event.client_at ?? event.clientAt,
    result: event.result,
  }
}

function rememberEvents(subjectId, events) {
  try { localStorage.setItem(`kam-revise-events-${subjectId}`, JSON.stringify(events)) } catch { /* ignore */ }
}

function recalledEvents(subjectId) {
  try { return JSON.parse(localStorage.getItem(`kam-revise-events-${subjectId}`) || '[]') } catch { return [] }
}

export async function localEvents(subjectId) {
  const stored = (await idbAll('events')).filter((e) => sameSubject(e.subject_id, subjectId))
  const backup = stored.length ? stored : recalledEvents(subjectId).filter((e) => sameSubject(e.subject_id ?? subjectId, subjectId))
  const seen = new Set(backup.map((event) => event.client_event_id).filter(Boolean))
  const queued = (await idbAll('queue')).filter((e) => sameSubject(e.subject_id, subjectId) && !seen.has(e.client_event_id))
  const rows = [...backup, ...queued].sort((a, b) => String(a.client_at).localeCompare(String(b.client_at)))
  if (rows.length) rememberEvents(subjectId, rows)
  return rows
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
