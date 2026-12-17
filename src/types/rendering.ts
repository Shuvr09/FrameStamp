import type { ImageMimeType } from './ImageItem.ts'

export type NormalizedPoint = Readonly<{ u: number; v: number }>

export const textLimits = {
  length: 1000,
  sizePercent: { min: 1, max: 30 },
  spacingPercent: { min: -5, max: 50 },
  rotation: { min: -180, max: 180 },
} as const

export const alignments = [
  'Top left',
  'Top center',
  'Top right',
  'Middle left',
  'Center',
  'Middle right',
  'Bottom left',
  'Bottom center',
  'Bottom right',
] as const

export interface Placement {
  /** Fraction of the shorter photo edge reserved on every side. */
  readonly margin: number
  readonly allowOverflow: boolean
  readonly opacity: number
  /** Clockwise degrees. */
  readonly rotation: number
  readonly position: NormalizedPoint | (typeof alignments)[number]
}

export interface TextWatermarkSettings extends Placement {
  readonly kind: 'text'
  readonly text: string
  readonly fontFamily: string
  readonly fontWeight: number
  readonly fontStyle: 'normal' | 'italic'
  readonly textAlign: 'left' | 'center' | 'right'
  /** Tracking in em, relative to the fitted font size. */
  readonly letterSpacing: number
  /** Font size as a fraction of the shorter oriented image edge. */
  readonly fontSize: number
  readonly color: string
  readonly shadow: boolean
  readonly outline: boolean
}

export interface LogoAsset {
  readonly file: File
  readonly width: number
  readonly height: number
  readonly source: HTMLCanvasElement
  release(): void
}

export interface LogoWatermarkSettings extends Placement {
  readonly kind: 'logo'
  readonly asset: LogoAsset | null
  /** Longest logo edge as a fraction of the shorter photo edge. */
  readonly scale: number
}

export type WatermarkSettings = TextWatermarkSettings | LogoWatermarkSettings

/** Export jobs and history only need the original file, never a preview canvas. */
export type LogoDraft = Omit<LogoWatermarkSettings, 'asset'> & {
  readonly file: File | null
}

export type ExportMark = TextWatermarkSettings | LogoDraft

export interface RenderOptions {
  readonly watermark: WatermarkSettings
  readonly signal?: AbortSignal
}

export interface ExportSettings {
  readonly format: ImageMimeType
  /** JPEG or WebP quality in [0, 1]. PNG is lossless. */
  readonly quality?: number
}

export const defaultWatermark: TextWatermarkSettings = {
  margin: 0.03,
  allowOverflow: false,
  kind: 'text',
  text: 'FrameStamp',
  fontFamily: 'Inter',
  fontWeight: 400,
  fontStyle: 'normal',
  textAlign: 'center',
  letterSpacing: 0,
  fontSize: 0.05,
  color: '#ffffff',
  opacity: 0.8,
  shadow: true,
  outline: false,
  rotation: 0,
  position: 'Bottom right',
}

export const defaultLogo: LogoWatermarkSettings = {
  margin: 0.03,
  allowOverflow: false,
  kind: 'logo',
  asset: null,
  scale: 0.25,
  opacity: 0.8,
  rotation: 0,
  position: 'Bottom right',
}
