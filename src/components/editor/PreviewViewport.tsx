import { Maximize, Minus, Plus } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type {
  Size,
  Point,
  WatermarkLayout,
} from '../../image-processing/geometry'
import { photoFrame } from '../../image-processing/interaction'
import { Button } from '../ui/Button'
import { Tooltip } from '../ui/Overlays'
import { WatermarkSelection } from './WatermarkSelection'

const levels = [1, 1.25, 1.5, 2, 3, 4]
const origin = { x: 0, y: 0 }

export function ZoomControls({
  index = 0,
  onChange,
}: {
  index?: number
  onChange?: (index: number) => void
}) {
  return (
    <div role="group" aria-label="Zoom controls" className="zoom-tools">
      <Tooltip label="Zoom out">
        <Button
          variant="ghost"
          className="icon-button"
          aria-label="Zoom out"
          disabled={!index}
          onClick={() => onChange?.(index - 1)}
        >
          <Minus aria-hidden="true" />
        </Button>
      </Tooltip>
      <span
        className="tabular-nums"
        aria-live="polite"
        title="Zoom relative to fit"
      >
        {onChange ? (
          <>
            {levels[index]}×<span className="sr-only"> relative to fit</span>
          </>
        ) : (
          '—'
        )}
      </span>
      <Tooltip label="Zoom in">
        <Button
          variant="ghost"
          className="icon-button"
          aria-label="Zoom in"
          disabled={!onChange || index === levels.length - 1}
          onClick={() => onChange?.(index + 1)}
        >
          <Plus aria-hidden="true" />
        </Button>
      </Tooltip>
      <span className="tool-divider" />
      <Tooltip label="Fit photo and reset pan">
        <Button
          variant="ghost"
          aria-label="Fit to view"
          aria-pressed={!!onChange && !index}
          disabled={!onChange}
          onClick={() => onChange?.(0)}
        >
          <Maximize aria-hidden="true" />
          Fit
        </Button>
      </Tooltip>
    </div>
  )
}

export function PreviewViewport({
  photo,
  layout,
  ready,
  before,
  onCompare,
  children,
}: {
  photo: Size
  layout?: WatermarkLayout & { preset?: string }
  ready: boolean
  before: boolean
  onCompare: (before: boolean) => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ width: 0, height: 0 })
  const [index, setIndex] = useState(0)
  const [pan, setPan] = useState(origin)
  const [panned, setPanned] = useState(false)
  const [preset, setPreset] = useState(layout?.preset)
  const drag = useRef<(Point & { id: number }) | null>(null)
  const frame = photoFrame(photo, view, levels[index], pan)
  const { left, top, width, height } = frame

  // A newly chosen preset can be outside the zoomed viewport. Reframe once,
  // leaving later pointer movement and Before/After comparisons undisturbed.
  if (preset !== layout?.preset) {
    setPreset(layout?.preset)
    if (index && layout?.preset) {
      setPan({
        x: width * (0.5 - layout.x / photo.width),
        y: height * (0.5 - layout.y / photo.height),
      })
      setPanned(false)
    }
  }

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setView({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  function zoom(next: number) {
    const scaled = photoFrame(photo, view, levels[next], origin)
    // Focus the watermark until the user pans to inspect a different area.
    const ratio = levels[next] / levels[index]
    if (!next) {
      setPanned(false)
      setPan(origin)
    } else if (!panned && layout)
      setPan({
        x: scaled.width * (0.5 - layout.x / photo.width),
        y: scaled.height * (0.5 - layout.y / photo.height),
      })
    else setPan({ x: frame.pan.x * ratio, y: frame.pan.y * ratio })
    setIndex(next)
  }

  return (
    <>
      <div
        ref={ref}
        className="photo-window"
        data-zoomed={index > 0}
        tabIndex={index ? 0 : undefined}
        role="group"
        aria-label="Photo viewport"
        aria-description="When zoomed, drag the background or use arrow keys to pan."
        onKeyDown={(e) => {
          if (
            !index ||
            e.target !== e.currentTarget ||
            !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
          )
            return
          e.preventDefault()
          setPanned(true)
          setPan({
            x:
              frame.pan.x +
              (e.key === 'ArrowLeft' ? 40 : e.key === 'ArrowRight' ? -40 : 0),
            y:
              frame.pan.y +
              (e.key === 'ArrowUp' ? 40 : e.key === 'ArrowDown' ? -40 : 0),
          })
        }}
        onPointerDown={(e) => {
          if (!index || !e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = {
            id: e.pointerId,
            x: e.clientX - frame.pan.x,
            y: e.clientY - frame.pan.y,
          }
        }}
        onPointerMove={(e) => {
          const start = drag.current
          if (start?.id === e.pointerId) {
            setPanned(true)
            setPan({ x: e.clientX - start.x, y: e.clientY - start.y })
          }
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null
        }}
      >
        <div className="photo-frame" style={{ left, top, width, height }}>
          {children}
          {layout && !before && (
            <WatermarkSelection
              measured={layout}
              photo={photo}
              frame={frame}
              view={view}
            />
          )}
        </div>
      </div>
      <div className="preview-tools">
        <div
          role="group"
          aria-label="Compare preview"
          className="compare-tools"
        >
          <Button
            variant="ghost"
            disabled={!ready}
            aria-pressed={before}
            aria-description="Show the original. Export settings stay unchanged."
            onClick={() => onCompare(true)}
          >
            Before
          </Button>
          <Button
            variant="ghost"
            disabled={!ready}
            aria-pressed={!before}
            aria-description="Show the edited photo."
            onClick={() => onCompare(false)}
          >
            After
          </Button>
        </div>
        <ZoomControls index={index} onChange={ready ? zoom : undefined} />
      </div>
    </>
  )
}
