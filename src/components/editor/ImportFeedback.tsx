import { AlertCircle, X } from 'lucide-react'
import type { ImageGallery } from '../../hooks/useImageGallery'
import { Button } from '../ui/Button'

export function ImportFeedback({ gallery }: { gallery: ImageGallery }) {
  const { progress, errors, cancel, dismissErrors } = gallery
  if (!progress && !errors.length) return null
  return (
    <div className="import-feedback">
      {progress && (
        <div className="import-progress">
          <span role="status" aria-atomic="true">
            Importing {progress.done + 1} of {progress.total}
          </span>
          <progress
            className="progress"
            aria-label="Files processed"
            max={progress.total}
            value={progress.done}
          />
          <Button variant="ghost" onClick={cancel} aria-label="Cancel import">
            Cancel
          </Button>
        </div>
      )}
      {errors.length > 0 && (
        <div className="import-errors">
          <AlertCircle className="text-danger" aria-hidden="true" />
          <div role="alert">
            <p>
              {errors.length === 1
                ? 'Couldn’t add this file'
                : `Couldn’t add ${errors.length} files`}
            </p>
            <ul aria-label="Rejected files" tabIndex={0}>
              {errors.map(({ name, id, reason }) => (
                <li key={id}>
                  <strong>
                    <bdi>{name}</bdi>
                  </strong>{' '}
                  — {reason}
                </li>
              ))}
            </ul>
          </div>
          <Button
            className="icon-button"
            variant="ghost"
            aria-label="Dismiss errors"
            onClick={dismissErrors}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  )
}
