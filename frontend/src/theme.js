export function themeChoice() {
  return localStorage.getItem('kam-theme') || 'system'
}

export function applyTheme(choice) {
  const mode = choice === 'light' || choice === 'dark' || choice === 'system' ? choice : 'system'
  localStorage.setItem('kam-theme', mode)
  const resolved = mode === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : mode
  document.documentElement.dataset.theme = resolved
}

export function resolvedTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function toggleTheme() {
  applyTheme(resolvedTheme() === 'dark' ? 'light' : 'dark')
}

export function watchTheme() {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    if (themeChoice() === 'system') applyTheme('system')
  }
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
