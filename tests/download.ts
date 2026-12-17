import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

export async function fixture(
  page: Page,
  width: number,
  height: number,
  name: string,
  color = 'transparent',
) {
  const mimeType = name.endsWith('.jpg') ? 'image/jpeg' : 'image/png'
  const bytes = await page.evaluate(
    async ({ width, height, color, mimeType }) => {
      const c = document.createElement('canvas')
      c.width = width
      c.height = height
      const ctx = c.getContext('2d')
      if (!ctx) throw new Error('Canvas unavailable')
      ctx.fillStyle = color
      ctx.fillRect(0, 0, width, height)
      const blob = await new Promise<Blob | null>((done) =>
        c.toBlob(done, mimeType),
      )
      if (!blob) throw new Error('Test image failed')
      return Array.from(new Uint8Array(await blob.arrayBuffer()))
    },
    { width, height, color, mimeType },
  )
  return { name, mimeType, buffer: Buffer.from(bytes) }
}

export async function readDownload(page: Page, button = 'Export and download') {
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: button, exact: true }).click()
  const download = await event
  const data = await readFile(await download.path())
  return { name: download.suggestedFilename(), data }
}

export async function inspect(page: Page, buffer: Buffer) {
  return page.evaluate(async (bytes) => {
    const source = await createImageBitmap(new Blob([new Uint8Array(bytes)]))
    const c = document.createElement('canvas')
    c.width = source.width
    c.height = source.height
    const ctx = c.getContext('2d')
    if (!ctx) throw new Error('No context')
    ctx.drawImage(source, 0, 0)
    source.close()
    const center = Array.from(
      ctx.getImageData(c.width / 2, c.height / 2, 1, 1).data,
    )
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data
    let minX = c.width,
      maxX = 0
    for (let p = 3; p < pixels.length; p += 4) {
      if (pixels[p] < 32) continue
      const x = ((p - 3) / 4) % c.width
      minX = Math.min(x, minX)
      maxX = Math.max(x, maxX)
    }
    return { width: c.width, height: c.height, center, minX, maxX }
  }, Array.from(buffer))
}
