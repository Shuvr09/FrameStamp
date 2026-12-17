import { Download, FileImage, Files, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useWatermark } from '../../hooks/useWatermark'
import { useExportRun } from '../../hooks/useExportRun'
import { formats, largeBatch, outputNames } from '../../image-processing/output'
import type { ImageItem } from '../../types/ImageItem'
import type { ExportSettings } from '../../types/rendering'
import { Button } from '../ui/Button'
import { Input, Select } from '../ui/Fields'
import { Badge, Progress } from '../ui/Feedback'
import { Dialog } from '../ui/Overlays'

export type ExportRequest = {
  items: ImageItem[]
  settings: ExportSettings
}

export function ExportDialog({
  items,
  settings,
  close,
}: ExportRequest & { close: () => void }) {
  const { exportMark } = useWatermark()
  const { phase, results, current, percent, download, run, cancel, busy } =
    useExportRun(settings)
  const review = phase === 'review'
  const total = items.length
  const [warn] = useState(() => largeBatch(items))
  const [limit, setLimit] = useState(
    warn ? Math.min(5, Math.ceil(total / 2)) : total,
  )
  const [base, setBase] = useState('')
  const [suffix, setSuffix] = useState('_framestamp')
  const [part, setPart] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [sources] = useState(() =>
    items.map(({ id, file, name }) => ({
      id,
      file,
      name,
      watermark: exportMark(id),
    })),
  )
  const jobs = useMemo(() => {
    const names = outputNames(
      sources.map((i) => i.name),
      settings.format,
      base,
      suffix,
    )
    return sources.map((item, index) => ({ ...item, name: names[index] }))
  }, [sources, settings.format, base, suffix])
  const failed = jobs.filter((j) => results.get(j.id)?.status === 'failed')
  function retry() {
    // Retries leave persistent failures at the back of the queue so a
    // permanently unreadable file cannot block later groups.
    const failures = new Map(failed.map((job) => [job.id, job]))
    const batch = []
    for (const id of results.keys()) {
      const job = failures.get(id)
      if (job) batch.push(job)
      if (batch.length === limit) break
    }
    setAttempt(attempt + 1)
    void run(batch, 'FrameStamp-retry-' + (attempt + 1) + '.zip')
  }
  const cancelled = jobs.filter(
    (j) => results.get(j.id)?.status === 'cancelled',
  )
  const completed = results.size - failed.length - cancelled.length
  const remaining = total - results.size
  const format = formats.find((f) => f.mime === settings.format)
  const active = jobs.find((j) => j.id === current)
  const title = review
    ? 'Review export'
    : busy
      ? 'Exporting photos'
      : 'Export summary'

  function next() {
    const number = part + 1
    const batch = jobs.slice(part * limit, number * limit)
    setPart(number)
    void run(
      batch,
      limit < total ? 'FrameStamp-part-' + number + '.zip' : 'FrameStamp.zip',
    )
  }

  return (
    <Dialog
      open
      focusHeading
      title={title}
      onClose={busy ? cancel : close}
      className="export-dialog"
      closeLabel={
        busy ? 'Stop processing and discard this group' : 'Close dialog'
      }
    >
      <div className="export-review">
        <div className="export-overview">
          {total > 1 ? (
            <Files aria-hidden="true" />
          ) : (
            <FileImage aria-hidden="true" />
          )}
          <strong>
            {total} {total === 1 ? 'photo' : 'photos'} · {format?.label}{' '}
            {settings.quality && Math.round(settings.quality * 100) + '%'}
          </strong>
          <Badge>Full resolution</Badge>
        </div>
        {review ? (
          <>
            <div className="export-names">
              <Input
                label="File name"
                placeholder="Original"
                aria-description="Leave blank to keep original names. A shared name adds numbers to multiple files."
                value={base}
                maxLength={38}
                onChange={(e) => setBase(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
              <Input
                label="Suffix"
                value={suffix}
                maxLength={16}
                onChange={(e) => setSuffix(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <p className="export-example" aria-live="polite">
              <span className="sr-only">Output filename </span>
              {jobs[0].name}
              {total > 1 && '  + ' + (total - 1) + ' more'}
            </p>
            {total > 1 && (
              <>
                <Select
                  label="Photos per download"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                >
                  {[...new Set([total, 25, 10, 5, Math.ceil(total / 2), 1])]
                    .filter((n) => n <= total)
                    .sort((a, b) => b - a)
                    .map((n) => (
                      <option key={n} value={n}>
                        {n === 1
                          ? 'One at a time'
                          : n === total
                            ? 'All ' + total + ' in one ZIP'
                            : n + ' per ZIP'}
                      </option>
                    ))}
                </Select>
                <p className={warn ? 'text-warning' : 'text-muted'}>
                  {warn && <strong>Large batch. </strong>}ZIP files can use
                  significant memory. Smaller groups download separately.
                </p>
              </>
            )}
            <p className="text-muted">
              <strong className="text-foreground">Metadata</strong>
              <br />
              Copies omit original EXIF, GPS and IPTC data. Your browser may add
              new metadata.
              {settings.format === 'image/jpeg' &&
                ' JPEG fills transparent areas with white.'}
            </p>
            <Button onClick={next}>
              <Download aria-hidden="true" />{' '}
              {limit < total ? 'Export first ' + limit : 'Export and download'}
            </Button>
          </>
        ) : (
          <>
            <p role="status" aria-atomic="true">
              {completed} completed · {failed.length} failed ·{' '}
              {cancelled.length} cancelled
              {remaining > 0 && ' · ' + remaining + ' remaining'}
            </p>
            {busy && (
              <Progress
                label={
                  phase === 'cancelling'
                    ? 'Cancelling after the current operation…'
                    : phase === 'packing'
                      ? 'Creating ZIP'
                      : 'Photos processed'
                }
                value={
                  phase === 'packing' ? percent : (100 * results.size) / total
                }
              />
            )}
            {active && (
              <p className="export-example">
                Rendering <bdi>{active.name}</bdi>
              </p>
            )}
            {!busy && failed.length > 0 && (
              <p role="alert" className="text-danger">
                {completed
                  ? 'Some files were skipped.'
                  : 'No files were exported.'}{' '}
                Retry failed files, or close this dialog to change settings.
              </p>
            )}
            {busy && (
              <p className="text-muted">
                Cancelling discards this group. Earlier downloads stay intact.
              </p>
            )}
            <ul
              className="export-results"
              aria-label="Exported files"
              tabIndex={0}
            >
              {jobs.map(({ id, name, file }) => {
                const result = results.get(id)
                return (
                  <li key={id}>
                    <span>{name}</span>
                    <Badge
                      tone={
                        result?.status === 'completed'
                          ? 'success'
                          : result?.status === 'failed'
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {result?.status ??
                        (id === current ? 'Rendering' : 'Queued')}
                    </Badge>
                    {result?.error && (
                      <span className="text-danger">
                        <bdi>{file.name}</bdi> — {result.error}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            {busy ? (
              <Button
                variant="outline"
                disabled={phase === 'cancelling'}
                onClick={cancel}
              >
                Cancel export
              </Button>
            ) : (
              <>
                {cancelled.length > 0 && (
                  <p className="text-muted">
                    Cancelled groups are discarded before download. Earlier
                    downloads are unchanged.
                  </p>
                )}
                {download && (
                  <p className="text-muted">
                    Download requested (
                    {Math.max(1, Math.round(download.size / 1024))} KiB).{' '}
                    <a
                      href={download.url}
                      download={download.name}
                      className="underline"
                    >
                      Download {download.name} again
                    </a>
                  </p>
                )}
                <div className="export-finish">
                  <Button variant="outline" onClick={close}>
                    Done
                  </Button>
                  {failed.length > 0 && (
                    <Button variant="secondary" onClick={retry}>
                      <RotateCcw aria-hidden="true" />
                      Retry failed
                      {failed.length > limit && ' (' + limit + ')'}
                    </Button>
                  )}
                  {remaining > 0 && (
                    <Button onClick={next}>
                      Export next {Math.min(remaining, limit)}
                    </Button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}
