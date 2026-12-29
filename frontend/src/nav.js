export function navigate(path) {
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

export function currentPath() {
  return `${window.location.pathname}${window.location.search}`
}

export function routeParts() {
  const url = new URL(window.location.href)
  return {
    parts: url.pathname.split('/').filter(Boolean),
    query: url.searchParams,
  }
}
