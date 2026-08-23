import { describe, expect, it } from 'vitest'
import {
  countVisibleFromStart,
  revealTabIndex,
  shiftTabStart,
  tabOverflowState,
  tabViewportPx,
  tabsOverflowRow,
  trackOffsetPx,
  wheelTabDelta
} from './tabOverflow'

describe('countVisibleFromStart', () => {
  it('uses actual tab widths against the window row', () => {
    expect(countVisibleFromStart([80, 80, 80, 80], 0, 200, 4)).toBe(2)
  })

  it('keeps at least one tab when the row is narrower than a tab', () => {
    expect(countVisibleFromStart([90, 90], 0, 40, 4)).toBe(1)
  })

  it('counts from the shifted start index', () => {
    expect(countVisibleFromStart([60, 120, 60, 60], 1, 200, 4)).toBe(2)
  })
})

describe('tabOverflowState', () => {
  it('shows only the right arrow at the start', () => {
    expect(tabOverflowState(6, 0, 3)).toEqual({
      start: 0,
      visibleCount: 3,
      canGoLeft: false,
      canGoRight: true
    })
  })

  it('shows both arrows in the middle', () => {
    expect(tabOverflowState(6, 2, 3)).toEqual({
      start: 2,
      visibleCount: 3,
      canGoLeft: true,
      canGoRight: true
    })
  })

  it('shows only the left arrow at the end', () => {
    expect(tabOverflowState(6, 5, 3)).toEqual({
      start: 3,
      visibleCount: 3,
      canGoLeft: true,
      canGoRight: false
    })
  })
})

describe('shiftTabStart', () => {
  it('moves one tab at a time', () => {
    expect(shiftTabStart(0, 1, 6, 3)).toBe(1)
    expect(shiftTabStart(1, -1, 6, 3)).toBe(0)
  })
})

describe('revealTabIndex', () => {
  it('shifts the window so the active tab stays visible', () => {
    expect(revealTabIndex(0, 2, 3, 6)).toBe(0)
    expect(revealTabIndex(5, 0, 3, 6)).toBe(3)
    expect(revealTabIndex(2, 1, 3, 6)).toBe(1)
  })
})

describe('trackOffsetPx', () => {
  it('sums hidden tab widths plus gaps', () => {
    expect(trackOffsetPx([40, 50, 60], 2, 4)).toBe(98)
  })
})

describe('tabsOverflowRow', () => {
  it('compares the full tab row against the window width', () => {
    expect(tabsOverflowRow([80, 80, 80], 260, 4)).toBe(false)
    expect(tabsOverflowRow([80, 80, 80], 160, 4)).toBe(true)
  })
})

describe('tabViewportPx', () => {
  it('reserves the arrow slot only after the row overflows', () => {
    expect(tabViewportPx(200, false, 44)).toBe(200)
    expect(tabViewportPx(200, true, 44)).toBe(156)
  })
})

describe('wheelTabDelta', () => {
  it('maps vertical or horizontal wheel movement to one tab', () => {
    expect(wheelTabDelta(0, 120)).toBe(1)
    expect(wheelTabDelta(0, -80)).toBe(-1)
    expect(wheelTabDelta(100, 10)).toBe(1)
    expect(wheelTabDelta(0, 0)).toBe(0)
  })
})
