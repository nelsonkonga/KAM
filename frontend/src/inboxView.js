export function isBounce(item) {
  const title = String(item.title || '').toLowerCase()
  return item.type === 'email_failed' || title.includes('non remis') || title.includes('not delivered')
}

export function collapseInbox(rows, t) {
  const bounce = []
  const rest = []
  for (const row of rows || []) {
    if (isBounce(row)) bounce.push(row)
    else rest.push(row)
  }
  if (!bounce.length) return rows || []
  const unreadN = bounce.filter((row) => !row.read).length
  const newest = bounce[0]
  return [{
    ...newest,
    ids: bounce.map((row) => row.id),
    read: unreadN === 0,
    body: bounce.length > 1 ? t('inbox.bounceMany', { n: String(bounce.length) }) : newest.body,
  }, ...rest]
}
