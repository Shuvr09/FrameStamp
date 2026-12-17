import {
  layoutWatermark,
  type Point,
  type Size,
  type WatermarkLayout,
} from './geometry.ts'
import { textLimits, type WatermarkSettings } from '../types/rendering.ts'

type Rect = Size & { left: number; top: number }
const limit = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, max))

// Pan is measured in viewport CSS pixels. Zoom 1 means fit, including a
// small gutter for the selection handles. Never pan past the photo edges.
export function photoFrame(photo: Size, view: Size, zoom: number, pan: Point) {
  const w = Math.max(1, view.width - 32),
    h = Math.max(1, view.height - 32)
  const scale = Math.min(w / photo.width, h / photo.height) * zoom
  const width = photo.width * scale,
    height = photo.height * scale
  const xMax = Math.max(0, (width - w) / 2),
    yMax = Math.max(0, (height - h) / 2)
  const x = limit(pan.x, -xMax, xMax),
    y = limit(pan.y, -yMax, yMax)
  return {
    width,
    height,
    left: (view.width - width) / 2 + x,
    top: (view.height - height) / 2 + y,
    pan: { x, y },
  }
}

// Capture can take a pointer outside the canvas. Preserve that delta here
// and clamp the mark only after subtracting the user's grab offset.
export function imagePoint(client: Point, rect: Rect, photo: Size): Point {
  if (!(rect.width > 0 && rect.height > 0))
    throw new RangeError('Photo is not visible.')
  return {
    x: ((client.x - rect.left) * photo.width) / rect.width,
    y: ((client.y - rect.top) * photo.height) / rect.height,
  }
}

export function moveCenter(
  photo: Size,
  layout: WatermarkLayout,
  mark: WatermarkSettings,
  point: Point,
  threshold = 0,
) {
  const vertical =
    threshold > 0 && Math.abs(point.x - photo.width / 2) <= threshold
  const horizontal =
    threshold > 0 && Math.abs(point.y - photo.height / 2) <= threshold
  const position = {
    u: vertical ? 0.5 : point.x / photo.width,
    v: horizontal ? 0.5 : point.y / photo.height,
  }
  const fitted = layoutWatermark(photo, layout.ink, { ...mark, position })
  return {
    position: { u: fitted.x / photo.width, v: fitted.y / photo.height },
    vertical,
    horizontal,
  }
}

// Project movement onto the rotated diagonal so the opposite corner stays
// fixed until the photograph bounds or size limits constrain the gesture.
export function resizeCorner(
  photo: Size,
  layout: WatermarkLayout,
  mark: WatermarkSettings,
  corner: Point,
  delta: Point,
) {
  const cos = Math.cos(layout.radians),
    sin = Math.sin(layout.radians)
  const dx = corner.x * layout.width * cos - corner.y * layout.height * sin
  const dy = corner.x * layout.width * sin + corner.y * layout.height * cos
  const factor = 1 + (dx * delta.x + dy * delta.y) / (dx * dx + dy * dy)
  const requested =
    (layout.sizePixels * factor) / Math.min(photo.width, photo.height)
  const size = limit(
    requested,
    0.01,
    mark.kind === 'text' ? textLimits.sizePercent.max / 100 : 1,
  )
  const next =
    mark.kind === 'text'
      ? { ...mark, fontSize: size }
      : { ...mark, scale: size }
  const fitted = layoutWatermark(photo, layout.ink, next)
  const ratio = (fitted.sizePixels / layout.sizePixels - 1) / 2
  const { position } = moveCenter(photo, fitted, next, {
    x: layout.x + dx * ratio,
    y: layout.y + dy * ratio,
  })
  return { size, position }
}

export function rotationAt(
  center: Point,
  start: Point,
  current: Point,
  degrees: number,
) {
  const angle = (p: Point) => Math.atan2(p.y - center.y, p.x - center.x)
  const next = degrees + ((angle(current) - angle(start)) * 180) / Math.PI
  return Math.round(((next + 540) % 360) - 180)
}
