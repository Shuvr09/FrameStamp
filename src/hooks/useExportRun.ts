import { useEffect, useRef, useState } from 'react'
import {
  exportBatch,
  type ExportJob,
  type FileResult,
  type ProgressEvent,
} from '../image-processing/exportBatch'
import type { ExportSettings } from '../types/rendering'

type Phase = 'review' | 'rendering' | 'packing' | 'cancelling' | 'finished'
type Download = { url: string; name: string; size: number }

export function useExportRun(settings: ExportSettings) {
  const [phase, setPhase] = useState<Phase>('review')
  const [results, setResults] = useState<ReadonlyMap<number, FileResult>>(
    new Map(),
  )
  const [current, setCurrent] = useState<number>()
  const [percent, setPercent] = useState(0)
  const [download, setDownload] = useState<Download>()
  const request = useRef<AbortController | null>(null)
  const url = useRef<string | null>(null)

  function releaseDownload() {
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = null
  }

  useEffect(
    () => () => {
      request.current?.abort()
      request.current = null
      releaseDownload()
    },
    [],
  )

  function cancel() {
    if (!request.current) return
    request.current.abort()
    setPhase('cancelling')
  }

  async function run(jobs: ExportJob[], archiveName: string) {
    if (!jobs.length || request.current) return
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    releaseDownload()
    setDownload(undefined)
    setPhase('rendering')
    const updates = new Map(results)
    for (const job of jobs) updates.delete(job.id)
    setResults(new Map(updates))

    function report(event: ProgressEvent) {
      if (request.current !== controller || signal.aborted) return
      switch (event.type) {
        case 'render':
          setCurrent(event.id)
          break
        case 'result':
          updates.set(event.result.id, event.result)
          setResults(new Map(updates))
          break
        case 'archive':
          setPhase('packing')
          setCurrent(undefined)
          setPercent(event.percent)
      }
    }

    try {
      const output = await exportBatch(
        jobs,
        settings,
        signal,
        report,
        archiveName,
      )
      if (output && !signal.aborted) {
        const link = document.createElement('a')
        url.current = URL.createObjectURL(output.blob)
        link.href = url.current
        link.download = output.name
        link.click()
        setDownload({
          name: output.name,
          url: url.current,
          size: output.blob.size,
        })
      }
    } catch {
      if (signal.aborted) return
      releaseDownload()
      // A failed archive did not deliver even the successfully encoded files.
      for (const { id } of jobs) {
        if (updates.get(id)?.status !== 'failed')
          updates.set(id, {
            id,
            status: 'failed',
            error:
              'Download could not be prepared. Try a smaller batch or a single file.',
          })
      }
    } finally {
      if (request.current === controller) {
        if (signal.aborted) {
          for (const { id } of jobs) {
            if (updates.get(id)?.status !== 'failed')
              updates.set(id, { id, status: 'cancelled' })
          }
        }
        request.current = null
        setResults(updates)
        setCurrent(undefined)
        setPhase('finished')
      }
    }
  }

  return {
    phase,
    results,
    current,
    percent,
    download,
    run,
    cancel,
    busy: phase !== 'review' && phase !== 'finished',
  }
}
