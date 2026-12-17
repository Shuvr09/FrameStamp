import { ImagePlus, Images, Trash2, Upload, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { ImageGallery } from '../../hooks/useImageGallery'
import { maxImageMiB } from '../../image-processing/validation'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Fields'
import { Dialog } from '../ui/Overlays'
import { LocalImage } from './LocalImage'

type Removal =
  | { type: 'clear' }
  | { type: 'removeSelected' }
  | { type: 'remove'; id: number; name: string }

export function Gallery({
  gallery,
  onPreview,
}: {
  gallery: ImageGallery
  onPreview?: () => void
}) {
  const { items, activeId, selected, dispatch, chooseFiles, clear, progress } =
    gallery
  const count = items.length
  const [removal, setRemoval] = useState<Removal>()
  const addButton = useRef<HTMLButtonElement>(null)
  const descriptionId = useId()
  const clearing = removal?.type === 'clear'

  function confirm() {
    if (!removal) return
    if (removal.type === 'clear') clear()
    else dispatch(removal)
    setRemoval(undefined)
    // The trigger may be disabled or gone by the time the dialog closes.
    requestAnimationFrame(() => addButton.current?.focus())
  }
  return (
    <div className="gallery">
      <div className="gallery-import">
        <Button
          ref={addButton}
          variant={count ? 'primary' : 'secondary'}
          className="w-full"
          onClick={chooseFiles}
        >
          <ImagePlus aria-hidden="true" />
          Add Images
        </Button>
        {!count && (
          <div className="drop-placeholder gallery-drop">
            <Upload aria-hidden="true" />
            <p>Drag and drop images here</p>
            <span>
              JPEG, PNG or WebP
              <br />
              Up to {maxImageMiB} MiB per image
            </span>
          </div>
        )}
      </div>
      <div className="gallery-selection">
        <Checkbox
          label="Select all"
          disabled={!count}
          checked={count > 0 && selected.size === count}
          ref={(node) => {
            if (node)
              node.indeterminate = selected.size > 0 && selected.size < count
          }}
          onChange={() => dispatch({ type: 'toggleAll' })}
        />
        <div className="flex items-center">
          {(count > 0 || progress) && (
            <Button
              variant="ghost"
              className="clear-gallery"
              aria-label="Clear gallery"
              aria-haspopup="dialog"
              onClick={() => setRemoval({ type: 'clear' })}
            >
              Clear
            </Button>
          )}
          <Button
            className="icon-button"
            variant="ghost"
            aria-label="Remove selected images"
            title="Remove selected images"
            disabled={!selected.size}
            aria-haspopup="dialog"
            onClick={() => setRemoval({ type: 'removeSelected' })}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
      <ul aria-label="Image thumbnails" className="gallery-thumbnails">
        {items.map((item, index) => {
          const description = `${item.name}, image ${index + 1}`
          return (
            <li key={item.id} data-active={activeId === item.id}>
              <input
                type="checkbox"
                className="checkbox"
                aria-label={`Select ${description}`}
                checked={selected.has(item.id)}
                onChange={() => dispatch({ type: 'toggle', id: item.id })}
              />
              <button
                type="button"
                className="thumbnail"
                aria-current={activeId === item.id ? 'true' : undefined}
                aria-label={`Preview ${description}`}
                title={item.name}
                onClick={() => {
                  dispatch({ type: 'activate', id: item.id })
                  onPreview?.()
                }}
              >
                <LocalImage source={item.thumbnail} />
                <span>
                  <strong>{item.name}</strong>
                  <small>
                    {item.width} × {item.height}
                  </small>
                </span>
              </button>
              <Button
                className="icon-button"
                variant="ghost"
                aria-label={`Remove ${description}`}
                title="Remove from gallery"
                aria-haspopup="dialog"
                onClick={() =>
                  setRemoval({ type: 'remove', id: item.id, name: item.name })
                }
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          )
        })}
      </ul>
      {!count && !progress && (
        <p className="empty-gallery">
          <Images aria-hidden="true" />
          No images in gallery
        </p>
      )}
      {removal && (
        <Dialog
          open
          title={
            clearing
              ? 'Clear gallery?'
              : removal.type === 'remove'
                ? 'Remove photo?'
                : 'Remove selected photos?'
          }
          className="removal-dialog"
          descriptionId={descriptionId}
          onClose={() => setRemoval(undefined)}
        >
          <div className="mt-4 grid gap-2 text-body" id={descriptionId}>
            <p>
              {clearing ? (
                <>
                  {count === 1
                    ? 'Remove the photo and its individual edits'
                    : `Remove all ${count} photos and their individual edits`}{' '}
                  from this session?
                  {progress && ' Pending imports will stop.'}
                </>
              ) : removal.type === 'remove' ? (
                <>
                  Remove{' '}
                  <strong>
                    <bdi>{removal.name}</bdi>
                  </strong>{' '}
                  and its individual edits from this session?
                </>
              ) : (
                <>
                  Remove {selected.size} selected{' '}
                  {selected.size === 1 ? 'photo' : 'photos'} and their
                  individual edits from this session?
                </>
              )}
            </p>
            <p className="text-muted">
              You can’t undo this. Original files stay on your device.
            </p>
          </div>
          <div className="cluster mt-5 justify-end">
            <Button variant="outline" onClick={() => setRemoval(undefined)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirm}>
              {clearing ? 'Clear gallery' : 'Remove'}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
