import {
  alignments,
  type NormalizedPoint,
  type WatermarkSettings,
} from '../types/rendering.ts'

export type Size = Readonly<{ width: number; height: number }>
export type Point = Readonly<{ x: number; y: number }>

export function clampUnit(value: number) {
  if (!Number.isFinite(value)) throw new RangeError('Expected a finite number.')
  return Math.min(1, Math.max(0, value))
}

export function toPixels({ u, v }: NormalizedPoint, image: Size) {
  return { x: clampUnit(u) * image.width, y: clampUnit(v) * image.height }
}

export function rotatedBounds({ width, height }: Size, radians: number) {
  const cos = Math.abs(Math.cos(radians))
  const sin = Math.abs(Math.sin(radians))
  return {
    width: width * cos + height * sin,
    height: width * sin + height * cos,
  }
}

// One unit is a font em for text or the longest side for a raster logo.
export function layoutWatermark(
  image: Size,
  ink: Size,
  settings: WatermarkSettings,
) {
  const { rotation, position } = settings
  const size = settings.kind === 'text' ? settings.fontSize : settings.scale
  if (
    ![image.width, image.height, ink.width, ink.height, size].every(
      (n) => Number.isFinite(n) && n > 0,
    ) ||
    !Number.isFinite(rotation)
  )
    throw new RangeError('Invalid image or watermark dimensions.')

  const edge = Math.min(image.width, image.height)
  const margin = Math.min(0.2, clampUnit(settings.margin)) * edge
  const overflow = settings.allowOverflow && typeof position !== 'string'
  const radians = ((rotation % 360) * Math.PI) / 180
  const bounds = rotatedBounds(ink, radians)
  const sizePixels = Math.min(
    size * edge,
    (image.width - 2 * margin) / bounds.width,
    (image.height - 2 * margin) / bounds.height,
  )
  const insetX = (bounds.width * sizePixels) / 2 + margin
  const insetY = (bounds.height * sizePixels) / 2 + margin

  let center
  if (typeof position === 'string') {
    const index = alignments.indexOf(position)
    if (index < 0) throw new RangeError('Invalid watermark alignment.')
    center = toPixels(
      { u: (index % 3) / 2, v: Math.floor(index / 3) / 2 },
      image,
    )
  } else {
    center = toPixels(position, image)
  }

  return {
    x: overflow
      ? center.x
      : Math.max(insetX, Math.min(center.x, image.width - insetX)),
    y: overflow
      ? center.y
      : Math.max(insetY, Math.min(center.y, image.height - insetY)),
    width: ink.width * sizePixels,
    height: ink.height * sizePixels,
    ink: { width: ink.width, height: ink.height },
    radians,
    sizePixels,
    opacity: clampUnit(settings.opacity),
  }
}

export type WatermarkLayout = ReturnType<typeof layoutWatermark>
