import { textLimits, type TextWatermarkSettings } from '../types/rendering.ts'

export const referenceSize = 256
const lineHeight = 1.4 * referenceSize

export function validateWatermark(mark: TextWatermarkSettings) {
  if (!mark.text.trim() || mark.text.length > textLimits.length)
    throw new RangeError(
      `Enter up to ${textLimits.length} characters of watermark text.`,
    )
  if (!mark.fontFamily.trim()) throw new Error('Choose a font family.')
  if (!/^#[0-9a-f]{6}$/i.test(mark.color))
    throw new Error('Use a six-digit hexadecimal watermark color.')
  if (
    !Number.isInteger(mark.fontWeight) ||
    mark.fontWeight < 100 ||
    mark.fontWeight > 900
  )
    throw new RangeError('Font weight must be between 100 and 900.')
  const { sizePercent, spacingPercent, rotation } = textLimits
  if (!(
    mark.fontSize >= sizePercent.min / 100 &&
    mark.fontSize <= sizePercent.max / 100
  ))
    throw new RangeError('Font size is outside the supported range.')
  if (!(
    mark.letterSpacing >= spacingPercent.min / 100 &&
    mark.letterSpacing <= spacingPercent.max / 100
  ))
    throw new RangeError('Letter spacing is outside the supported range.')
  if (
    !(mark.rotation >= rotation.min && mark.rotation <= rotation.max) ||
    !Number.isFinite(mark.opacity)
  )
    throw new RangeError('Invalid rotation or opacity.')
}

type Ink = Pick<
  TextMetrics,
  | 'actualBoundingBoxLeft'
  | 'actualBoundingBoxRight'
  | 'actualBoundingBoxAscent'
  | 'actualBoundingBoxDescent'
>

// Keep each shaped line intact. Only explicit newlines break a line.
// Blank rows between lines consume a baseline interval without adding ink.
export function layoutText(
  mark: TextWatermarkSettings,
  measure: (text: string) => Ink,
) {
  const lines = []
  let width = 0
  let top = Infinity
  let bottom = -Infinity
  for (const [index, text] of mark.text.split(/\r\n?|\n/).entries()) {
    if (!text.trim()) continue
    const metrics = measure(text)
    const baseline = index * lineHeight
    const left = metrics.actualBoundingBoxLeft
    const lineWidth = left + metrics.actualBoundingBoxRight
    if (lineWidth <= 0) continue
    top = Math.min(top, baseline - metrics.actualBoundingBoxAscent)
    bottom = Math.max(bottom, baseline + metrics.actualBoundingBoxDescent)
    width = Math.max(width, lineWidth)
    lines.push({ text, baseline, left, lineWidth })
  }
  if (!lines.length || !(bottom > top))
    throw new Error('Enter visible watermark characters.')
  const stroke = mark.outline ? referenceSize * 0.065 : 0
  const align = { left: 0, center: 0.5, right: 1 }[mark.textAlign]
  return {
    width: (width + stroke) / referenceSize,
    height: (bottom - top + stroke) / referenceSize,
    stroke,
    lines: lines.map(({ text, baseline, left, lineWidth }) => ({
      text,
      x: left - width / 2 + (width - lineWidth) * align,
      y: baseline - (top + bottom) / 2,
    })),
  }
}
