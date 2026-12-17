import type {
  ExportSettings,
  ExportMark,
  RenderOptions,
  TextWatermarkSettings,
  LogoAsset,
  LogoWatermarkSettings,
} from '../types/rendering.ts'
import { decodeImage } from './decodeImage.ts'
import { ImportError, validateImage } from './validation.ts'
import { layoutWatermark } from './geometry.ts'
import { layoutText, referenceSize, validateWatermark } from './textLayout.ts'

const previewLimit = 1600

type Photo = {
  source: CanvasImageSource
  width: number
  height: number
}

function contextFor(canvas: HTMLCanvasElement, width: number, height: number) {
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const context = canvas.getContext('2d')
  if (
    !context ||
    canvas.width !== width ||
    canvas.height !== height ||
    context.isContextLost?.()
  )
    throw new Error('This browser cannot create a canvas at this resolution.')
  return context
}

async function loadFont(mark: TextWatermarkSettings) {
  validateWatermark(mark)
  const { fontFamily, fontStyle, fontWeight, text } = mark
  const family = CSS.escape(fontFamily.trim())
  const font = `${fontStyle} ${fontWeight} ${referenceSize}px ${family}, "Noto Sans Bengali", Inter, sans-serif`
  await document.fonts.load(font, text)
  return font
}

function outlineColor(color: string) {
  const rgb = Number.parseInt(color.slice(1), 16)
  const brightness =
    0.299 * (rgb >> 16) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255)
  return brightness > 145 ? '#111318' : '#ffffff'
}

type Layer =
  | (TextWatermarkSettings & { font: string })
  | (LogoWatermarkSettings & { image: Photo })

type FinalOptions = {
  watermark: ExportMark | RenderOptions['watermark']
  signal?: AbortSignal
}

function measureLayer(ctx: CanvasRenderingContext2D, mark: Layer) {
  if (mark.kind === 'logo') {
    const { width, height } = mark.image
    const longest = Math.max(width, height)
    return {
      kind: mark.kind,
      source: mark.image.source,
      width: width / longest,
      height: height / longest,
    }
  }
  ctx.font = mark.font
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  if ('letterSpacing' in ctx)
    ctx.letterSpacing = `${mark.letterSpacing * referenceSize}px`
  else if (mark.letterSpacing)
    throw new Error('Letter spacing is unavailable in this browser.')
  return {
    kind: mark.kind,
    settings: mark,
    ...layoutText(mark, (text) => ctx.measureText(text)),
  }
}

function draw(
  canvas: HTMLCanvasElement,
  photo: Photo,
  size: { width: number; height: number },
  mark: Layer | null,
  flatten: boolean,
) {
  const ctx = contextFor(canvas, size.width, size.height)
  if (flatten) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, size.width, size.height)
  } else ctx.clearRect(0, 0, size.width, size.height)
  ctx.drawImage(photo.source, 0, 0, size.width, size.height)
  if (!mark || mark.opacity <= 0) return
  const block = measureLayer(ctx, mark)
  const layout = layoutWatermark(photo, block, mark)
  const pixels = layout.sizePixels
  ctx.save()
  try {
    ctx.scale(size.width / photo.width, size.height / photo.height)
    ctx.translate(layout.x, layout.y)
    ctx.rotate(layout.radians)
    ctx.globalAlpha = layout.opacity
    if (block.kind === 'logo') {
      const w = block.width * pixels
      const h = block.height * pixels
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(block.source, -w / 2, -h / 2, w, h)
    } else {
      const { color, shadow } = block.settings
      ctx.scale(pixels / referenceSize, pixels / referenceSize)
      ctx.fillStyle = color
      if (shadow) {
        // Canvas shadows use backing pixels and ignore the current transform.
        const shadowSize = (pixels * size.height) / photo.height
        ctx.shadowColor = 'rgba(0,0,0,0.55)'
        ctx.shadowBlur = shadowSize * 0.12
        ctx.shadowOffsetY = shadowSize * 0.04
      }
      if (block.stroke) {
        ctx.strokeStyle = outlineColor(color)
        ctx.lineJoin = 'round'
        ctx.lineWidth = block.stroke
        for (const line of block.lines)
          ctx.strokeText(line.text, line.x, line.y)
        ctx.shadowColor = 'transparent'
      }
      for (const line of block.lines) ctx.fillText(line.text, line.x, line.y)
    }
  } finally {
    ctx.restore()
  }
  if (ctx.isContextLost?.())
    throw new Error('The browser lost the drawing surface.')
  return layout
}

async function composite(
  target: HTMLCanvasElement,
  photo: Photo,
  size: { width: number; height: number },
  { watermark, signal }: FinalOptions,
  output?: ExportSettings,
) {
  let original: Awaited<ReturnType<typeof decodeImage>> | undefined
  let layer: Layer | null = null
  try {
    if (watermark.kind === 'text') {
      if (output || watermark.text.trim())
        layer = { ...watermark, font: await loadFont(watermark) }
    } else {
      const asset = 'asset' in watermark ? watermark.asset : null
      const file = 'file' in watermark ? watermark.file : asset?.file
      if (output && file) {
        // Always start from the validated raster file, even if its preview was released.
        await validateImage(file)
        signal?.throwIfAborted()
        original = await decodeImage(file)
      } else if (output) {
        throw new Error('Choose a logo before exporting.')
      } else if (asset && !asset.source.width) {
        throw new Error('The logo preview has been released.')
      }
      const image = original ?? asset
      if (image) layer = { ...watermark, asset, image }
    }
    signal?.throwIfAborted()
    return draw(target, photo, size, layer, output?.format === 'image/jpeg')
  } finally {
    original?.release()
  }
}

// The session owns the reduced source. Decoded originals only survive the copy.
async function prepareSource(file: File, signal?: AbortSignal) {
  signal?.throwIfAborted()
  const source = document.createElement('canvas')
  const image = await decodeImage(file)
  const { width, height } = image
  try {
    signal?.throwIfAborted()
    if (!width || !height) throw new Error('Invalid image dimensions.')
    const scale = Math.min(1, previewLimit / Math.max(width, height))
    const ctx = contextFor(
      source,
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    )
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image.source, 0, 0, source.width, source.height)
    if (ctx.isContextLost?.()) throw new Error('Preview canvas unavailable.')
  } catch (error) {
    source.width = source.height = 0
    throw error
  } finally {
    image.release()
  }

  return {
    source,
    width,
    height,
    release() {
      source.width = source.height = 0
    },
  }
}

export async function prepareLogo(
  file: File,
  signal?: AbortSignal,
): Promise<LogoAsset> {
  signal?.throwIfAborted()
  await validateImage(file)
  try {
    return { file, ...(await prepareSource(file, signal)) }
  } catch {
    signal?.throwIfAborted()
    throw new ImportError(
      'Could not decode this logo. Try a different PNG, JPEG or WebP file.',
    )
  }
}

export async function preparePreview(file: File, signal?: AbortSignal) {
  const photo = await prepareSource(file, signal)
  return {
    async render(
      target: HTMLCanvasElement,
      options: RenderOptions | { watermark: null; signal?: AbortSignal },
    ) {
      options.signal?.throwIfAborted()
      if (!photo.source.width) throw new Error('The preview has been released.')
      if (options.watermark === null)
        return draw(target, photo, photo.source, null, false)
      return composite(target, photo, photo.source, options)
    },
    release: photo.release,
  }
}

function encode(
  canvas: HTMLCanvasElement,
  { format, quality }: ExportSettings,
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob?.size)
          reject(new Error('Image encoding failed at this resolution.'))
        else if (blob.type !== format)
          reject(new Error(`This browser cannot encode ${format}. Try PNG.`))
        else resolve(blob)
      },
      format,
      format === 'image/png' ? undefined : quality,
    )
  })
}

export async function renderExport(
  file: File,
  { watermark, signal }: FinalOptions,
  settings: ExportSettings,
): Promise<Blob> {
  signal?.throwIfAborted()
  const { quality } = settings
  if (quality !== undefined && !(quality >= 0 && quality <= 1))
    throw new RangeError('Quality must be between 0 and 1.')
  const canvas = document.createElement('canvas')
  try {
    const image = await decodeImage(file)
    try {
      signal?.throwIfAborted()
      await composite(canvas, image, image, { watermark, signal }, settings)
    } finally {
      image.release()
    }
    signal?.throwIfAborted()
    const blob = await encode(canvas, settings)
    signal?.throwIfAborted()
    return blob
  } finally {
    canvas.width = canvas.height = 0
  }
}
