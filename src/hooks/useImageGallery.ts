import { useEffect, useReducer, useRef, useState } from 'react'
import { importImage } from '../image-processing/importImage'
import { ImportError } from '../image-processing/validation'
import { emptyGallery, galleryReducer } from '../state/gallery'

type Queue = {
  pending: File[]
  current: AbortController | null
  nextId: number
}

type Rejection = { id: number; name: string; reason: string }

function stop(queue: Queue) {
  queue.pending.length = 0
  queue.current?.abort()
}

export function useImageGallery() {
  const [state, dispatch] = useReducer(galleryReducer, emptyGallery)
  const [errors, setErrors] = useState<Rejection[]>([])
  const [progress, setProgress] = useState<{
    done: number
    total: number
  } | null>(null)
  const queue = useRef<Queue>({ pending: [], current: null, nextId: 1 })
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const jobs = queue.current
    return () => stop(jobs)
  }, [])

  async function addFiles(files: FileList) {
    if (!files.length) return
    const jobs = queue.current
    const count = files.length
    for (const file of files) jobs.pending.push(file)
    setProgress((previous) => ({
      done: previous?.done ?? 0,
      total: (previous?.total ?? 0) + count,
    }))

    // The current worker also drains any new drops. Even after cancellation
    // wait for a native decode to release its bitmap before starting another.
    if (jobs.current) return
    while (jobs.pending.length) {
      const file = jobs.pending.shift()
      if (!file) break
      const id = jobs.nextId++
      const controller = new AbortController()
      jobs.current = controller
      const { signal } = controller
      try {
        const item = await importImage(file, id, signal)
        if (!signal.aborted) dispatch({ type: 'add', item })
      } catch (error) {
        if (!signal.aborted) {
          const reason =
            error instanceof ImportError
              ? error.message
              : 'Could not read the file. Check that it is accessible.'
          setErrors((previous) => [
            ...previous,
            { id, name: file.name, reason },
          ])
        }
      } finally {
        jobs.current = null
        if (!signal.aborted)
          setProgress((previous) =>
            previous && previous.done + 1 < previous.total
              ? { ...previous, done: previous.done + 1 }
              : null,
          )
      }
    }
  }

  function cancel() {
    stop(queue.current)
    setProgress(null)
  }

  function clear() {
    cancel()
    dispatch({ type: 'clear' })
    setErrors([])
  }

  return {
    ...state,
    active: state.items.find((item) => item.id === state.activeId),
    dispatch,
    picker,
    addFiles,
    errors,
    progress,
    cancel,
    clear,
    chooseFiles: () => picker.current?.click(),
    dismissErrors: () => setErrors([]),
  }
}

export type ImageGallery = Omit<ReturnType<typeof useImageGallery>, 'picker'>
