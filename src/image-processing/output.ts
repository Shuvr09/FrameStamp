import type { ImageItem, ImageMimeType } from '../types/ImageItem.ts'
import type { ExportSettings } from '../types/rendering.ts'

export const formats = [
  { mime: 'image/jpeg', label: 'JPEG', extension: 'jpg' },
  { mime: 'image/png', label: 'PNG', extension: 'png' },
  { mime: 'image/webp', label: 'WebP', extension: 'webp' },
] as const

export function outputSettings(
  format: ImageMimeType,
  percent: number,
): ExportSettings {
  return format === 'image/png'
    ? { format }
    : { format, quality: percent / 100 }
}

// This blank one-pixel probe never receives user data. The real encoder must
// still check the returned Blob because a large canvas can fail separately.
export function availableFormats() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  try {
    return formats.filter(({ mime }) => {
      try {
        return canvas.toDataURL(mime).startsWith('data:' + mime + ';')
      } catch {
        return false
      }
    })
  } finally {
    canvas.width = canvas.height = 0
  }
}

function clean(value: string, max: number) {
  const safe = value
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Bidi_Control}<>:"/\\|?*]/gu, '_')
    .replace(/^[. ]+|[. ]+$/g, '')
  return Array.from(safe).slice(0, max).join('').trimEnd()
}

// Reserve names before splitting or retrying to keep every part consistent.
export function outputNames(
  names: string[],
  format: ImageMimeType,
  base: string,
  suffix: string,
) {
  const target = formats.find((item) => item.mime === format)
  if (!target) throw new Error('Unsupported output format.')
  const used = new Set<string>()
  const counters = new Map<string, number>()
  const prefix = clean(base, 38)
  const ending = clean(suffix, 16)
  return names.map((name, index) => {
    const stem = prefix
      ? prefix +
        (names.length > 1 ? '_' + String(index + 1).padStart(3, '0') : '')
      : clean(name.replace(/\.[^.]+$/, ''), 42) || 'photo'
    const candidate = stem + ending
    const root = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(candidate)
      ? '_' + candidate
      : candidate
    const key = root.toLowerCase()
    let n = counters.get(key) ?? 1
    let unique = root
    while (used.has(unique.toLowerCase())) unique = root + '_' + ++n
    counters.set(key, n)
    used.add(unique.toLowerCase())
    return unique + '.' + target.extension
  })
}

// Conservative prompts, not predictions of peak heap or compressed sizes.
export function largeBatch(
  items: readonly Pick<ImageItem, 'width' | 'height' | 'size'>[],
) {
  if (items.length < 2) return false
  return (
    items.length > 25 ||
    items.reduce((sum, image) => sum + image.size, 0) >= 128 * 1024 ** 2 ||
    items.reduce((sum, image) => sum + image.width * image.height, 0) >=
      128_000_000
  )
}
