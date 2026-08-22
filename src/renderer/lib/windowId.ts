export function readWindowId(): string {
  const fromQuery = new URLSearchParams(window.location.search).get('windowId')
  if (fromQuery) {
    return fromQuery
  }
  throw new Error('windowId is missing from the query string')
}
