import { test, expect } from 'vitest'
import {
  largeBatch,
  outputNames,
  outputSettings,
} from '../src/image-processing/output.ts'

test('output names handle collisions, reserved characters and Unicode safely', () => {
  expect(
    outputNames(['a.jpg', 'A.webp', 'a_2.png', 'a.png'], 'image/jpeg', '', ''),
  ).toEqual(['a.jpg', 'A_2.jpg', 'a_2_2.jpg', 'a_3.jpg'])
  expect(
    outputNames(['../বন.png', 'CON.png', 'A?.jpg'], 'image/webp', '', ''),
  ).toEqual(['_বন.webp', '_CON.webp', 'A_.webp'])
  expect(outputNames(['X', 'X'], 'image/png', 'Studio', '_final')).toEqual([
    'Studio_001_final.png',
    'Studio_002_final.png',
  ])
  expect(outputNames(['.jpg'], 'image/jpeg', '', '_framestamp')).toEqual([
    'photo_framestamp.jpg',
  ])
  const [long] = outputNames(['🗻'.repeat(200)], 'image/png', '', '_signed')
  expect(Buffer.byteLength(long)).toBeLessThan(255)
  expect(long).toMatch(/_signed\.png$/)
})

test('quality only applies to lossy formats and large groups are flagged before encoding', () => {
  expect(outputSettings('image/jpeg', 75)).toEqual({
    format: 'image/jpeg',
    quality: 0.75,
  })
  expect(outputSettings('image/webp', 90)).toEqual({
    format: 'image/webp',
    quality: 0.9,
  })
  expect(outputSettings('image/png', 85)).toEqual({ format: 'image/png' })
  const big = { width: 8000, height: 8000, size: 1024 }
  expect(largeBatch([big])).toBe(false)
  expect(largeBatch([big, big])).toBe(true)
  expect(
    largeBatch(Array(26).fill({ width: 100, height: 100, size: 2048 })),
  ).toBe(true)
})
