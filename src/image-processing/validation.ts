import type { ImageMimeType } from '../types/ImageItem.ts'

export const maxImageMiB = 50
export const acceptedImages =
  'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'

export class ImportError extends Error {}

function identify(bytes: Uint8Array): ImageMimeType | undefined {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return 'image/jpeg'
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte))
    return 'image/png'
  const header = String.fromCharCode(...bytes)
  if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP')
    return 'image/webp'
}

export async function validateImage(file: File): Promise<ImageMimeType> {
  if (!file.size)
    throw new ImportError('The file is empty. Choose a different copy.')
  if (file.size > maxImageMiB * 1024 ** 2)
    throw new ImportError(`The file exceeds the ${maxImageMiB} MiB limit.`)

  const signature = identify(
    new Uint8Array(await file.slice(0, 12).arrayBuffer()),
  )
  if (!signature)
    throw new ImportError(
      'Unsupported or damaged file. Choose a JPEG, PNG or WebP image.',
    )
  // Some file pickers omit a type or report only a generic binary type.
  if (
    file.type &&
    file.type !== 'application/octet-stream' &&
    file.type !== signature
  )
    throw new ImportError(
      'File type does not match the image data. Check the original file.',
    )
  return signature
}
