import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useWatermark } from '../../hooks/useWatermark'
import { acceptedImages, maxImageMiB } from '../../image-processing/validation'
import type { LogoAsset } from '../../types/rendering'
import { Button } from '../ui/Button'
import { Slider } from '../ui/Fields'
import { Loading } from '../ui/Feedback'

function LogoPreview({ asset }: { asset: LogoAsset }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const scale = Math.min(1, 600 / asset.width, 280 / asset.height)
    canvas.width = Math.max(1, Math.round(asset.width * scale))
    canvas.height = Math.max(1, Math.round(asset.height * scale))
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(asset.source, 0, 0, canvas.width, canvas.height)
    }
    return () => {
      canvas.width = canvas.height = 0
    }
  }, [asset])
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Logo preview: ${asset.file.name}`}
    />
  )
}

export function LogoFields() {
  const { logo, updateLogo, chooseLogo, removeLogo, loading, error } =
    useWatermark()
  const { asset } = logo
  const picker = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const size = Math.round(logo.scale * 1000) / 10
  return (
    <>
      <input
        hidden
        type="file"
        aria-label="Local logo file"
        accept={acceptedImages}
        ref={picker}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void chooseLogo(file)
        }}
      />
      <div
        className="logo-import"
        data-dragging={dragging}
        onDragOver={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (event.dataTransfer.types.includes('Files')) {
            event.dataTransfer.dropEffect = 'copy'
            setDragging(true)
          }
        }}
        onDragLeave={(event) => {
          if (!(
            event.relatedTarget instanceof Node &&
            event.currentTarget.contains(event.relatedTarget)
          ))
            setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          const file = event.dataTransfer.files[0]
          if (file) void chooseLogo(file)
        }}
      >
        {asset ? (
          <>
            <div className="logo-preview">
              <LogoPreview asset={asset} />
            </div>
            <div className="logo-info">
              <strong title={asset.file.name}>{asset.file.name}</strong>
              <span>
                {asset.width} × {asset.height} px
              </span>
            </div>
          </>
        ) : (
          <div className="drop-placeholder">
            <ImagePlus aria-hidden="true" />
            <p>Drop a logo here</p>
            <span>PNG, JPEG or WebP · Up to {maxImageMiB} MiB</span>
          </div>
        )}
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => picker.current?.click()}
          >
            {asset ? (
              <RefreshCw aria-hidden="true" />
            ) : (
              <ImagePlus aria-hidden="true" />
            )}
            {asset ? 'Replace logo' : 'Choose Logo'}
          </Button>
          {(asset || loading) && (
            <Button
              variant="outline"
              className="icon-button"
              aria-label={asset ? 'Remove logo' : 'Cancel logo import'}
              title={asset ? 'Remove logo' : 'Cancel logo import'}
              onClick={removeLogo}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </div>
        {loading && <Loading label="Reading logo" />}
        {error && (
          <p role="alert" className="text-caption text-danger">
            {error} {asset && 'Your previous logo is still active.'}
          </p>
        )}
      </div>
      <Slider
        label="Logo size"
        step={0.1}
        value={size}
        valueText={`${size}%`}
        min={1}
        max={100}
        disabled={!asset}
        aria-description="Longest logo edge as a percentage of the shorter photo edge. Aspect ratio is preserved."
        onChange={(e) => updateLogo({ scale: e.target.valueAsNumber / 100 })}
      />
    </>
  )
}
