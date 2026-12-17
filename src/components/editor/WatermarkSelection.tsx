import { RotateCw } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react'
import { useWatermark } from '../../hooks/useWatermark'
import {
  layoutWatermark,
  type Size,
  type Point,
  type WatermarkLayout,
} from '../../image-processing/geometry'
import {
  imagePoint,
  moveCenter,
  resizeCorner,
  rotationAt,
} from '../../image-processing/interaction'
import type { WatermarkSettings } from '../../types/rendering'

const corners = [
  { name: 'nw', x: -1, y: -1 },
  { name: 'ne', x: 1, y: -1 },
  { name: 'se', x: 1, y: 1 },
  { name: 'sw', x: -1, y: 1 },
] as const
type Handle = 'move' | 'rotate' | (typeof corners)[number]
type Gesture = {
  id: number
  handle: Handle
  start: Point
  layout: WatermarkLayout
  mark: WatermarkSettings
  rect: DOMRect
}

export function WatermarkSelection({
  photo,
  measured,
  frame,
  view,
}: {
  photo: Size
  measured: WatermarkLayout
  frame: Size & { left: number; top: number }
  view: Size
}) {
  const { watermark, updateLogo, updateText, historyAction } = useWatermark()
  const change = watermark.kind === 'text' ? updateText : updateLogo
  const layout = layoutWatermark(photo, measured.ink, watermark)
  // The rotation stem extends along the local vertical of the rotated box.
  const scale = frame.width / photo.width
  const distance = (layout.height * scale) / 2 + 26
  const handleX =
    frame.left + layout.x * scale + distance * Math.sin(layout.radians)
  const handleY =
    frame.top + layout.y * scale - distance * Math.cos(layout.radians)
  const flip =
    handleX < 12 ||
    handleX > view.width - 12 ||
    handleY < 12 ||
    handleY > view.height - 12
  const gesture = useRef<Gesture | null>(null)
  const [guides, setGuides] = useState({ horizontal: false, vertical: false })
  const [dragging, setDragging] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  useEffect(
    () => () => {
      if (gesture.current) historyAction({ type: 'cancel' })
    },
    [historyAction],
  )

  function start(e: PointerEvent<HTMLDivElement>) {
    const target = e.target instanceof Element ? e.target : null
    const handle: Handle = target?.closest('.rotate-handle')
      ? 'rotate'
      : (corners.find((c) => c.name === target?.getAttribute('data-corner')) ??
        'move')
    if (!e.isPrimary || e.button !== 0 || gesture.current) return
    e.preventDefault()
    e.stopPropagation()
    const box = e.currentTarget
    const rect = box.parentElement?.getBoundingClientRect()
    if (!rect?.width || !rect.height) return
    box.focus({ preventScroll: true })
    box.setPointerCapture(e.pointerId)
    gesture.current = {
      id: e.pointerId,
      handle,
      layout,
      mark: watermark,
      rect,
      start: imagePoint({ x: e.clientX, y: e.clientY }, rect, photo),
    }
    historyAction({ type: 'begin' })
    setDragging(true)
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.id !== e.pointerId) return
    const { layout, rect, mark, start, handle } = drag
    const pointer = imagePoint({ x: e.clientX, y: e.clientY }, rect, photo)
    const delta = { x: pointer.x - start.x, y: pointer.y - start.y }
    if (handle === 'move') {
      const threshold = e.altKey ? 0 : (6 * photo.width) / rect.width
      const { position, horizontal, vertical } = moveCenter(
        photo,
        layout,
        mark,
        { x: layout.x + delta.x, y: layout.y + delta.y },
        threshold,
      )
      setGuides({ horizontal, vertical })
      change({ position })
    } else if (handle === 'rotate') {
      change({
        rotation: rotationAt(layout, start, pointer, mark.rotation),
        position: { u: layout.x / photo.width, v: layout.y / photo.height },
      })
    } else {
      const { size, position } = resizeCorner(
        photo,
        layout,
        mark,
        handle,
        delta,
      )
      if (mark.kind === 'text') updateText({ fontSize: size, position })
      else updateLogo({ scale: size, position })
    }
  }

  function finish(cancel: boolean, id?: number) {
    if (!gesture.current || (id !== undefined && id !== gesture.current.id))
      return
    gesture.current = null
    setDragging(false)
    setGuides({ horizontal: false, vertical: false })
    historyAction({ type: cancel ? 'cancel' : 'commit' })
  }

  function keyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape' && gesture.current) {
      e.preventDefault()
      finish(true)
      return
    }
    if (
      gesture.current ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    )
      return
    e.preventDefault()
    e.stopPropagation()
    const step = e.shiftKey ? 10 : 1
    const x =
      layout.x +
      (e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0)
    const y =
      layout.y +
      (e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0)
    const { position } = moveCenter(photo, layout, watermark, { x, y })
    setAnnouncement(
      `Center ${Math.round(position.u * photo.width)} pixels from left, ${Math.round(position.v * photo.height)} from top.`,
    )
    change({ position })
  }

  return (
    <>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
      {guides.horizontal && (
        <span aria-hidden="true" className="center-guide horizontal" />
      )}
      {guides.vertical && (
        <span aria-hidden="true" className="center-guide vertical" />
      )}
      <div
        role="group"
        tabIndex={0}
        aria-label="Watermark position"
        aria-description="Drag or use arrow keys to move one pixel. Hold Shift for ten pixels. Adjust size and rotation in Watermark controls."
        className="watermark-selection"
        data-dragging={dragging}
        style={{
          left: `${(layout.x / photo.width) * 100}%`,
          top: `${(layout.y / photo.height) * 100}%`,
          width: `${(layout.width / photo.width) * 100}%`,
          height: `${(layout.height / photo.height) * 100}%`,
          transform: `translate(-50%, -50%) rotate(${layout.radians}rad)`,
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={(e) => finish(false, e.pointerId)}
        onPointerCancel={(e) => finish(true, e.pointerId)}
        onLostPointerCapture={(e) => finish(true, e.pointerId)}
        onKeyDown={keyDown}
      >
        {corners.map((corner) => (
          <div
            aria-hidden="true"
            key={corner.name}
            className="resize-handle"
            data-corner={corner.name}
          />
        ))}
        <div aria-hidden="true" className="rotate-handle" data-flip={flip}>
          <RotateCw />
        </div>
      </div>
    </>
  )
}
