export type ImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp'

export interface ImageItem {
  readonly id: number
  readonly file: File
  readonly name: string
  readonly mimeType: ImageMimeType
  readonly size: number
  readonly width: number
  readonly height: number
  readonly thumbnail: Blob
}
