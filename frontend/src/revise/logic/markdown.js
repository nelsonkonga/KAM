import katex from 'katex'

const DANGEROUS = /javascript:|data:text\/html|<script/i

export function renderMarkdown(text, { mediaSrc } = {}) {
  if (!text) return ''
  const slots = []
  const protectedText = String(text)
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
      slots.push(mathHtml(tex, true))
      return `\u0000MATH${slots.length - 1}\u0000`
    })
    .replace(/\$([^$\n]+)\$/g, (_, tex) => {
      slots.push(mathHtml(tex, false))
      return `\u0000MATH${slots.length - 1}\u0000`
    })
  const escaped = escapeHtml(protectedText)
  const blocks = escaped.replace(/\r\n/g, '\n').split('\n\n')
  return restore(blocks.map((block) => formatBlock(block, mediaSrc)).join(''), slots)
}

function mathHtml(tex, display) {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'html' })
  } catch {
    return `<code class="tex">${escapeHtml(tex)}</code>`
  }
}

function restore(html, slots) {
  return html.replace(/\u0000MATH(\d+)\u0000/g, (_, index) => slots[Number(index)] || '')
}

function formatBlock(block, mediaSrc) {
  const lines = block.split('\n')
  if (lines[0].startsWith('```')) {
    const body = lines.slice(1).join('\n').replace(/```$/, '')
    return `<pre class="code"><code>${body}</code></pre>`
  }
  if (lines[0].startsWith('|')) {
    return table(lines)
  }
  if (lines.every((line) => line.startsWith('- '))) {
    return `<ul>${lines.map((line) => `<li>${inline(line.slice(2), mediaSrc)}</li>`).join('')}</ul>`
  }
  if (/^#{1,3} /.test(lines[0])) {
    const level = lines[0].match(/^#+/)[0].length
    return `<h${level}>${inline(lines[0].replace(/^#+ /, ''), mediaSrc)}</h${level}>`
  }
  return `<p>${lines.map((line) => inline(line, mediaSrc)).join('<br/>')}</p>`
}

function table(lines) {
  const rows = lines.filter((line) => line.trim() && !/^\|?\s*-+/.test(line))
  const html = rows.map((line, i) => {
    const cells = line.split('|').filter((c, idx, arr) => !(idx === 0 || idx === arr.length - 1 && c.trim() === ''))
    const tag = i === 0 ? 'th' : 'td'
    return `<tr>${cells.map((c) => `<${tag}>${inline(c.trim())}</${tag}>`).join('')}</tr>`
  }).join('')
  return `<table>${html}</table>`
}

function inline(text, mediaSrc) {
  let out = text
  out = out.replace(/`([^`]+)`/g, '<code class="cmd">$1</code>')
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/(^|[^\*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
  out = out.replace(/\^([A-Za-z0-9]+)/g, '<sup>$1</sup>')
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    if (DANGEROUS.test(src) || src.includes('://')) return escapeHtml(alt)
    const url = mediaSrc ? mediaSrc(src) : src
    return `<img alt="${escapeHtml(alt)}" src="${escapeHtml(url)}" loading="lazy"/>`
  })
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    if (DANGEROUS.test(href) || !href.startsWith('http')) return escapeHtml(label)
    return `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${label}</a>`
  })
  return out
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
