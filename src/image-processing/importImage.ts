import type { ImageItem } from '../types/ImageItem'
import { decodeImage } from './decodeImage'
import { ImportError, validateImage } from './validation'

async function makeThumbnail(
  source: CanvasImageSource,
  width: number,
  height: number,
) {
  const scale = Math.min(1, 160 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  try {
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable')
    context.imageSmoothingQuality = 'high'
    context.drawImage(source, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))),
        'image/webp',
        0.82,
      )
    })
  } catch {
    throw new ImportError('Could not create a thumbnail. Try a smaller image.')
  } finally {
    canvas.width = canvas.height = 0
  }
}

export async function importImage(
  file: File,
  id: number,
  signal: AbortSignal,
): Promise<ImageItem> {
  const mimeType = await validateImage(file)
  signal.throwIfAborted()
  const image = await decodeImage(file).catch(() => {
    throw new ImportError(
      'Could not decode this image. It may be damaged or too large for this browser.',
    )
  })
  try {
    signal.throwIfAborted()
    const { width, height, source } = image
    if (!width || !height) throw new ImportError('Invalid image dimensions.')
    const thumbnail = await makeThumbnail(source, width, height)
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      mimeType,
      width,
      height,
      thumbnail,
    }
  } finally {
    image.release()
  }
}
