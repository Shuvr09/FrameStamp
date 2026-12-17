import { test, expect } from 'vitest'
import {
  maxImageMiB,
  validateImage,
} from '../src/image-processing/validation.ts'

test('validation checks zero length and size before decoding, even with a supported MIME type', async () => {
  const empty = new File([], 'empty.jpg', { type: 'image/jpeg' })
  await expect(validateImage(empty)).rejects.toThrow('empty')
  // Exercise the boundary without allocating a large binary fixture.
  const large = new File([new Uint8Array([255, 216, 255])], 'large.jpg', {
    type: 'image/jpeg',
  })
  Object.defineProperty(large, 'size', { value: maxImageMiB * 1024 ** 2 + 1 })
  await expect(validateImage(large)).rejects.toThrow('exceeds')
})
