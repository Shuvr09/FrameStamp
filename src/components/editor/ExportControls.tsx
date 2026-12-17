import { Download, SquareCheck } from 'lucide-react'
import type { ImageMimeType } from '../../types/ImageItem'
import type { ImageGallery } from '../../hooks/useImageGallery'
import { useWatermark } from '../../hooks/useWatermark'
import { availableFormats, outputSettings } from '../../image-processing/output'
import { Button } from '../ui/Button'
import { Select, Slider } from '../ui/Fields'
import type { ExportRequest } from './ExportDialog'

const supported = availableFormats()
export type OutputPreferences = {
  format?: ImageMimeType
  quality: number
}

export function ExportControls({
  gallery,
  review,
  preferences,
  change,
}: {
  gallery: ImageGallery
  review: (request: ExportRequest) => void
  preferences: OutputPreferences
  change: (options: OutputPreferences) => void
}) {
  const { items, selected, active, progress } = gallery
  const { loading } = useWatermark()
  const count = selected.size
  const { format = supported[0]?.mime, quality } = preferences
  const disabled = !items.length || !!progress || loading || !supported.length
  const png = format === 'image/png'
  function prepare(photos: typeof items) {
    if (!disabled && photos.length)
      review({ items: photos, settings: outputSettings(format, quality) })
  }
  return (
    <div className="export-controls">
      <span className="selection-total" aria-live="polite" aria-atomic="true">
        <SquareCheck aria-hidden="true" />
        {count} {count === 1 ? 'image' : 'images'} selected
      </span>
      <Select
        label="Export format"
        disabled={disabled}
        value={format}
        onChange={(e) => {
          const entry = supported.find((f) => f.mime === e.target.value)
          if (entry) change({ quality, format: entry.mime })
        }}
      >
        {supported.map((f) => (
          <option key={f.mime} value={f.mime}>
            {f.label}
          </option>
        ))}
      </Select>
      {!supported.length && <p role="alert">No image encoder available.</p>}
      <Slider
        label="Quality"
        min={1}
        max={100}
        value={png ? 100 : quality}
        valueText={png ? 'Lossless' : quality + '%'}
        onChange={(e) => change({ format, quality: e.target.valueAsNumber })}
        disabled={disabled || png}
      />
      <div className="export-actions">
        <Button
          variant="ghost"
          disabled={disabled || !active}
          onClick={() => active && prepare([active])}
          aria-haspopup="dialog"
          aria-description="Review a full-size copy of the active photo, including its edits."
        >
          Export Photo
        </Button>
        <Button
          variant="outline"
          disabled={disabled || !count}
          aria-haspopup="dialog"
          aria-description="Review copies of the photos checked in the gallery."
          onClick={() => prepare(items.filter((i) => selected.has(i.id)))}
        >
          Export Selected
        </Button>
        <Button
          disabled={disabled}
          aria-haspopup="dialog"
          aria-description="Review copies of every photo in the gallery."
          onClick={() => prepare(items)}
        >
          <Download aria-hidden="true" />
          Export All
        </Button>
      </div>
    </div>
  )
}
