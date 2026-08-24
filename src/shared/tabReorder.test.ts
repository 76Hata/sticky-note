import { describe, expect, it } from 'vitest'
import { insertIndexFromX, moveNoteId, tabMidpoints } from './tabReorder'

describe('insertIndexFromX', () => {
  it('places the dragged tab between two remaining tabs', () => {
    expect(insertIndexFromX([40, 120], 80)).toBe(1)
  })

  it('places the dragged tab at the start or end', () => {
    expect(insertIndexFromX([40, 120], 10)).toBe(0)
    expect(insertIndexFromX([40, 120], 200)).toBe(2)
  })
})

describe('moveNoteId', () => {
  it('moves C between A and B', () => {
    expect(moveNoteId(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'c', 'b'])
  })

  it('leaves the order unchanged when the insert index is the same slot', () => {
    expect(moveNoteId(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'b', 'c'])
  })
})

describe('tabMidpoints', () => {
  it('uses the horizontal center of each tab', () => {
    expect(tabMidpoints([{ left: 0, width: 80 }, { left: 84, width: 80 }])).toEqual([40, 124])
  })
})
