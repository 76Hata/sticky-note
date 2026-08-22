import type { StickyApi } from '../shared/ipc'

declare global {
  interface Window {
    sticky: StickyApi
  }
}

export {}
