import JSZip from 'jszip'
import type { ExportMark, ExportSettings } from '../types/rendering.ts'
import { renderExport } from './render.ts'

export type ExportJob = {
  id: number
  file: File
  name: string
  watermark: ExportMark
}
export type FileResult = {
  id: number
  status: 'completed' | 'failed' | 'cancelled'
  error?: string
}
export type ProgressEvent =
  | { type: 'render'; id: number }
  | { type: 'result'; result: FileResult }
  | { type: 'archive'; percent: number }

export async function exportBatch(
  jobs: readonly ExportJob[],
  settings: ExportSettings,
  signal: AbortSignal,
  report: (event: ProgressEvent) => void,
  archiveName: string,
) {
  const archive = jobs.length > 1 ? new JSZip() : null
  let single: Blob | undefined
  let bytes = 0
  if (jobs.length > 65535) throw new Error('Too many ZIP entries.')
  for (const job of jobs) {
    const { id, name, file, watermark } = job
    if (signal.aborted) break
    report({ type: 'render', id })
    try {
      const blob = await renderExport(file, { watermark, signal }, settings)
      if (signal.aborted) break
      if (archive) {
        // Leave room for headers and filenames within classic ZIP limits.
        if (bytes + blob.size > 3 * 1024 ** 3)
          throw new Error('ZIP size limit reached. Choose a smaller batch.')
        archive.file(name, blob)
        bytes += blob.size
      } else single = blob
      report({ type: 'result', result: { id, status: 'completed' } })
    } catch (error) {
      if (signal.aborted) break
      const reason =
        error instanceof Error && !(error instanceof DOMException)
          ? error.message
          : 'Could not read or encode this file. Try PNG or a smaller batch.'
      report({
        type: 'result',
        result: { id, status: 'failed', error: reason },
      })
    }
  }

  if (signal.aborted) return
  if (single) return { blob: single, name: jobs[0].name }
  if (!archive || !bytes) return
  report({ type: 'archive', percent: 0 })
  let last = 0
  const blob = await archive.generateAsync(
    { type: 'blob', compression: 'STORE', streamFiles: true },
    ({ percent }) => {
      const current = Math.floor(percent)
      if (!signal.aborted && current > last) {
        last = current
        report({ type: 'archive', percent: current })
      }
    },
  )
  if (signal.aborted) return
  if (!blob.size) throw new Error('ZIP generation failed.')
  return { blob, name: archiveName }
}
