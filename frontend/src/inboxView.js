export function isBounce(item) {
  const title = String(item.title || '').toLowerCase()
  return item.type === 'email_failed' || title.includes('non remis') || title.includes('not delivered')
}

export function rewriteInboxText(text, t) {
  const raw = String(text || '')
  const fr = raw.match(/Vous avez (\d+) cartes? dues? pour (.+?)\.?$/i) || raw.match(/Vous avez (\d+) carte\(s\) due\(s\) pour (.+?)\.?$/i)
  const en = raw.match(/You have (\d+) due cards? for (.+?)\.?$/i) || raw.match(/You have (\d+) due card\(s\) for (.+?)\.?$/i)
  const match = fr || en
  if (!match) return raw
  const n = Number(match[1])
  const subject = match[2].replace(/\.$/, '')
  if (fr) return n === 1 ? t('inbox.dueOne', { subject }) : t('inbox.dueMany', { n: String(n), subject })
  return n === 1 ? t('inbox.dueOne', { subject }) : t('inbox.dueMany', { n: String(n), subject })
}

export function collapseInbox(rows, t) {
  return (rows || [])
    .filter((row) => !isBounce(row))
    .map((row) => ({
      ...row,
      title: rewriteInboxText(row.title, t),
      body: rewriteInboxText(row.body, t),
    }))
}
