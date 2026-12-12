import { describe, expect, test } from 'vitest'
import { CLIP_GEOMETRY } from './clip-geometry'

type Rect = { left: number; top: number; right: number; bottom: number }
const clipProblems = new Function(`${CLIP_GEOMETRY}; return clipProblems`)() as (text: Rect, box: Rect, radius: number) => string[]

// A pill chip 109 x 29 px with a 999 px radius (the effective radius is half the height).
const chip = { left: 0, top: 0, right: 109, bottom: 29 }

describe('clip geometry of the probe', () => {
  test('centred glyphs inside a pill are not clipped', () => {
    expect(clipProblems({ left: 30, top: 7, right: 79, bottom: 22 }, chip, 999)).toEqual([])
  })

  test('glyphs that reach into the rounded end are clipped', () => {
    expect(clipProblems({ left: 1, top: 4, right: 60, bottom: 25 }, chip, 999)).toEqual(['corner'])
  })

  test('glyphs that run past the box are clipped', () => {
    expect(clipProblems({ left: 10, top: 7, right: 120, bottom: 22 }, { left: 0, top: 0, right: 109, bottom: 60 }, 0)).toEqual(['box'])
  })

  test('a rounded card corner cuts the first glyph at the top left', () => {
    expect(clipProblems({ left: 1, top: 1, right: 60, bottom: 20 }, { left: 0, top: 0, right: 200, bottom: 100 }, 28)).toEqual(['corner'])
  })

  test('text well inside a rounded card is fine', () => {
    expect(clipProblems({ left: 16, top: 14, right: 90, bottom: 40 }, { left: 0, top: 0, right: 200, bottom: 100 }, 28)).toEqual([])
  })
})
