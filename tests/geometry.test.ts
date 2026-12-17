import { expect, test } from 'vitest'
import {
  clampUnit,
  layoutWatermark,
  rotatedBounds,
  toPixels,
} from '../src/image-processing/geometry.ts'
import { alignments, defaultWatermark } from '../src/types/rendering.ts'

const image = { width: 600, height: 400 }
const ink = { width: 4, height: 1 }

test('normalized centers convert to oriented pixels independently of preview scale', () => {
  const point = { u: 0.75, v: 0.25 }
  expect(toPixels(point, image)).toEqual({ x: 450, y: 100 })
  expect(toPixels(point, { width: 6000, height: 4000 })).toEqual({
    x: 4500,
    y: 1000,
  })
  expect(toPixels({ u: -1, v: 2 }, image)).toEqual({ x: 0, y: 400 })
})

test('font size uses the shorter edge in landscape, portrait and square photos', () => {
  for (const photo of [
    image,
    { width: 400, height: 600 },
    { width: 400, height: 400 },
  ]) {
    expect(layoutWatermark(photo, ink, defaultWatermark).sizePixels).toBe(20)
  }
  expect(
    layoutWatermark({ width: 6000, height: 4000 }, ink, defaultWatermark)
      .sizePixels,
  ).toBe(200)
  expect(() =>
    layoutWatermark({ width: 0, height: 400 }, ink, defaultWatermark),
  ).toThrow(RangeError)
})

test('opacity clamps to the canvas range and rejects non-finite settings', () => {
  for (const opacity of [-1, 0, 0.35, 1, 2]) {
    const plan = layoutWatermark(image, ink, { ...defaultWatermark, opacity })
    expect(plan.opacity).toBe(Math.max(0, Math.min(1, opacity)))
  }
  expect(() => clampUnit(NaN)).toThrow(RangeError)
})

test('nine alignments inset ink by 3% and a zero margin permits edge placement', () => {
  // 80 by 20 pixels of ink plus a 12 pixel margin.
  const centers = alignments.map((position) => {
    const { x, y } = layoutWatermark(image, ink, {
      ...defaultWatermark,
      position,
    })
    return [x, y]
  })
  expect(centers).toEqual([
    [52, 22],
    [300, 22],
    [548, 22],
    [52, 200],
    [300, 200],
    [548, 200],
    [52, 378],
    [300, 378],
    [548, 378],
  ])
  expect(
    layoutWatermark(image, ink, {
      ...defaultWatermark,
      position: { u: 1, v: 0 },
      margin: 0,
    }),
  ).toMatchObject({ x: 560, y: 10 })
})

test('rotated bounds swap at 90 degrees and fit oversized text before clamping', () => {
  const rightAngle = rotatedBounds(ink, Math.PI / 2)
  expect(rightAngle.width).toBeCloseTo(1)
  expect(rightAngle.height).toBeCloseTo(4)
  for (const rotation of [-45, 45]) {
    const layout = layoutWatermark(image, ink, {
      ...defaultWatermark,
      rotation,
      fontSize: 2,
      margin: 0,
      position: { u: 0, v: 1 },
    })
    // At 45 degrees both projected edges are (4 + 1) / sqrt(2) em.
    expect(layout.sizePixels).toBeCloseTo((400 * Math.SQRT2) / 5)
    expect(layout.x).toBeCloseTo(200)
    expect(layout.y).toBeCloseTo(200)
  }
})
