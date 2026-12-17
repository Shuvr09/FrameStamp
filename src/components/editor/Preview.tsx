import { FileImage, FolderOpen, Image, Scaling } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { preparePreview } from '../../image-processing/render'
import type { WatermarkLayout } from '../../image-processing/geometry'
import { PreviewViewport, ZoomControls } from './PreviewViewport'
import type { ImageItem } from '../../types/ImageItem'
import { useWatermark } from '../../hooks/useWatermark'
import { maxImageMiB } from '../../image-processing/validation'
import { Button } from '../ui/Button'
import { EmptyState, Loading } from '../ui/Feedback'

type PreviewSource = Awaited<ReturnType<typeof preparePreview>>

function PhotoPreview({ image }: { image: ImageItem }) {
  const { watermark } = useWatermark()
  // The original view belongs to this edit only. A new edit always shows its result.
  const [originalFor, setOriginalFor] = useState<typeof watermark>()
  if (originalFor && originalFor !== watermark) setOriginalFor(undefined)
  const mark = originalFor ? null : watermark
  const description =
    watermark.kind === 'text'
      ? watermark.text.trim() && `Text watermark: ${watermark.text}`
      : watermark.asset && `Logo watermark: ${watermark.asset.file.name}`
  const [source, setSource] = useState<PreviewSource>()
  const [layout, setLayout] = useState<WatermarkLayout & { preset?: string }>()
  const ref = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  )

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const controller = new AbortController()
    const { signal } = controller

    let prepared: PreviewSource | undefined
    const frame = requestAnimationFrame(() => {
      preparePreview(image.file, signal).then(
        (preview) => {
          if (signal.aborted) return preview.release()
          prepared = preview
          setSource(preview)
        },
        () => {
          if (!signal.aborted) setStatus('failed')
        },
      )
    })
    return () => {
      cancelAnimationFrame(frame)
      controller.abort()
      prepared?.release()
      canvas.width = canvas.height = 0
    }
  }, [image])

  useEffect(() => {
    const canvas = ref.current
    if (!source || !canvas) return
    const controller = new AbortController()
    const { signal } = controller
    const frame = requestAnimationFrame(() => {
      source.render(canvas, { watermark: mark, signal }).then(
        (next) => {
          if (!signal.aborted) {
            // Retain the edited frame while comparing against the original.
            if (mark)
              setLayout(
                next && {
                  ...next,
                  preset:
                    typeof mark.position === 'string'
                      ? mark.position
                      : undefined,
                },
              )
            setStatus('ready')
          }
        },
        () => {
          if (signal.aborted) return
          canvas.width = canvas.height = 0
          setStatus('failed')
        },
      )
    })
    return () => {
      cancelAnimationFrame(frame)
      controller.abort()
    }
  }, [source, mark])

  return (
    <>
      {status === 'loading' && <Loading label="Preparing photo preview…" />}
      {status === 'failed' && (
        <p role="alert">
          Couldn’t display this photo. Reset the watermark or try a smaller
          copy.
        </p>
      )}
      <PreviewViewport
        photo={image}
        ready={status === 'ready'}
        layout={status === 'ready' ? layout : undefined}
        before={!mark}
        onCompare={(before) => setOriginalFor(before ? watermark : undefined)}
      >
        <canvas
          ref={ref}
          aria-busy={status === 'loading'}
          hidden={status !== 'ready'}
          className="active-photo"
          role="img"
          aria-label={image.name}
          aria-description={
            !mark
              ? 'Original photo without a watermark'
              : description && watermark.opacity > 0
                ? description
                : 'No visible watermark'
          }
        />
      </PreviewViewport>
    </>
  )
}

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KiB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MiB`
}

export function Preview({
  grid,
  active,
  chooseFiles,
}: {
  grid: boolean
  active?: ImageItem
  chooseFiles: () => void
}) {
  return (
    <section aria-label="Image preview" className="editor-preview">
      <div className="preview-stage" data-grid={grid} data-loaded={!!active}>
        {active ? (
          <PhotoPreview key={active.id} image={active} />
        ) : (
          <EmptyState
            icon={Image}
            title="Add photos to your gallery"
            action={
              <Button onClick={chooseFiles}>
                <FolderOpen aria-hidden="true" />
                Choose photos
              </Button>
            }
            className="preview-empty"
          >
            <span className="preview-message">
              Drop JPEG, PNG or WebP files here.
              <br />
              Up to {maxImageMiB} MiB each. Photos stay on your device.
            </span>
          </EmptyState>
        )}
        {!active && <ZoomControls />}
      </div>
      <div className="preview-meta" aria-live="polite">
        {active && <strong title={active.name}>{active.name}</strong>}
        <span>
          <Scaling aria-hidden="true" />
          <span className={active ? 'sr-only' : ''}>Original size</span>
          {active ? `${active.width} × ${active.height} px` : '—'}
        </span>
        <span>
          <FileImage aria-hidden="true" />
          <span className={active ? 'sr-only' : ''}>Format</span>
          {active ? active.mimeType.slice(6).toUpperCase() : '—'}
        </span>
        {active && (
          <span title={`${active.size} bytes`}>{fileSize(active.size)}</span>
        )}
      </div>
    </section>
  )
}
