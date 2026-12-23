import { describe, expect, it } from 'vitest'
import { schemaScorePostHoleDetail } from './post-request'

const accepts = (hole: object) => schemaScorePostHoleDetail.safeParse({ hole_number: 1, ...hole }).success

describe('schemaScorePostHoleDetail', () => {
  it('accepts raw_score 0 only for an X hole', () => {
    expect(accepts({ raw_score: 0, x_hole: true })).toBe(true)
    expect(accepts({ raw_score: 0, x_hole: false })).toBe(false)
    expect(accepts({ raw_score: 0 })).toBe(false)
  })

  it('keeps accepting strokes and refusing negatives', () => {
    expect(accepts({ raw_score: 4 })).toBe(true)
    expect(accepts({ raw_score: 1, x_hole: true })).toBe(true)
    expect(accepts({ raw_score: -1, x_hole: true })).toBe(false)
  })
})
