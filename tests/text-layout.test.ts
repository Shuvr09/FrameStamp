import { expect, test } from 'vitest'
import { layoutWatermark } from '../src/image-processing/geometry.ts'
import {
  layoutText,
  referenceSize,
  validateWatermark,
} from '../src/image-processing/textLayout.ts'
import {
  defaultWatermark,
  textLimits,
  type TextWatermarkSettings,
} from '../src/types/rendering.ts'

test('rejects unusable text, unsupported numbers and malformed colors', () => {
  const invalid: Partial<TextWatermarkSettings>[] = [
    { text: ' \n\t' },
    { text: 'x'.repeat(textLimits.length + 1) },
    { fontFamily: ' ' },
    { fontWeight: 0 },
    { fontWeight: 901 },
    { fontWeight: 400.5 },
    { color: 'blue' },
    { color: '#abcdeZ' },
    { fontSize: 0 },
    { fontSize: 0.31 },
    { letterSpacing: -0.06 },
    { letterSpacing: 0.51 },
    { opacity: NaN },
    { rotation: 181 },
    { rotation: -Infinity },
  ]
  for (const values of invalid) {
    expect(() =>
      validateWatermark({ ...defaultWatermark, ...values }),
    ).toThrow()
  }
  for (const opacity of [0, 1]) {
    expect(() =>
      validateWatermark({
        ...defaultWatermark,
        opacity,
        rotation: -180,
        letterSpacing: -0.05,
        fontSize: 0.01,
      }),
    ).not.toThrow()
  }
})

function measure(text: string) {
  return {
    actualBoundingBoxLeft: 5,
    actualBoundingBoxRight: text === 'A' ? 95 : 195,
    actualBoundingBoxAscent: 180,
    actualBoundingBoxDescent: 20,
  }
}

test('line alignment accounts for ink overhang and skips blank ink while preserving blank rows', () => {
  for (const textAlign of ['left', 'center', 'right'] as const) {
    const measured: string[] = []
    const block = layoutText(
      { ...defaultWatermark, text: 'A\r\n\r\nচিত্র', textAlign },
      (line) => {
        measured.push(line)
        return measure(line)
      },
    )
    expect(measured).toEqual(['A', 'চিত্র'])
    const [first, last] = block.lines
    expect(last.y - first.y).toBeCloseTo(2 * 1.4 * referenceSize)
    expect(last.x).toBe(-95)
    expect(first.x).toBe({ left: -95, center: -45, right: 5 }[textAlign])
    expect(block.height).toBeCloseTo(2 * 1.4 + 200 / referenceSize)
  }
})

test('outlined multiline ink fits after rotation even at the maximum text length', () => {
  const mark = {
    ...defaultWatermark,
    text: 'A\n' + 'B'.repeat(textLimits.length - 2),
    outline: true,
    rotation: 90,
    fontSize: 0.3,
  }
  const block = layoutText(mark, (text) => ({
    ...measure(text),
    actualBoundingBoxRight: text.length * 120 - 5,
  }))
  expect(block.width).toBeCloseTo((998 * 120 + block.stroke) / referenceSize)
  const plan = layoutWatermark({ width: 800, height: 400 }, block, mark)
  expect(plan.sizePixels * block.width).toBeCloseTo(400 - 24)
  expect(plan.y).toBeCloseTo(200)
  expect(plan.x + (block.height * plan.sizePixels) / 2).toBeCloseTo(800 - 12)
})
