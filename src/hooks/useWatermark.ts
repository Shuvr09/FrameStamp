import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { prepareLogo } from '../image-processing/render'
import { ImportError } from '../image-processing/validation'
import type {
  LogoAsset,
  LogoWatermarkSettings,
  WatermarkSettings,
} from '../types/rendering'
import type { ImageItem } from '../types/ImageItem'
import {
  initialHistory,
  settingsFor,
  watermarkReducer,
  type Edit,
  type LogoChanges,
  type TextChanges,
} from '../state/watermarks'

export function useWatermarkSession(
  activeId: number | null,
  items: readonly ImageItem[],
) {
  const [history, dispatch] = useReducer(watermarkReducer, initialHistory)
  const { present } = history
  const draft = settingsFor(present, activeId)
  const { mode, text, logo: logoDraft } = draft
  const { file } = logoDraft
  const [asset, setAsset] = useState<LogoAsset | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)
  const previousCount = useRef(items.length)
  const custom = activeId !== null && present.overrides.has(activeId)

  useEffect(() => {
    if (items.length < previousCount.current)
      dispatch({ type: 'prune', ids: new Set(items.map((item) => item.id)) })
    previousCount.current = items.length
  }, [items])

  function edit(edit: Edit) {
    dispatch({ type: 'edit', id: activeId, edit })
  }

  // A snapshot stores only the File. Restore its bounded raster on demand.
  // A fresh picker result arrives in the same batch as the corresponding edit.
  if (asset && asset.file !== file) setAsset(null)
  useEffect(() => () => asset?.release(), [asset])
  useEffect(() => {
    if (!file || asset) return
    const controller = new AbortController()
    prepareLogo(file, controller.signal).then(
      (next) => {
        if (controller.signal.aborted) next.release()
        else setAsset(next)
      },
      () => {
        if (!controller.signal.aborted)
          setError('Cannot reopen this logo. Choose another file.')
      },
    )
    return () => controller.abort()
  }, [file, asset])

  useEffect(() => {
    return () => {
      pending.current?.abort()
    }
  }, [activeId, custom])

  const cancelImport = useCallback(() => {
    pending.current?.abort()
    pending.current = null
    setLoading(false)
    setError('')
  }, [])

  async function chooseLogo(nextFile: File) {
    cancelImport()
    const request = new AbortController()
    pending.current = request
    setLoading(true)
    try {
      const next = await prepareLogo(nextFile, request.signal)
      if (request.signal.aborted) next.release()
      else {
        setAsset(next)
        edit({ type: 'file', file: nextFile })
      }
    } catch (reason) {
      if (!request.signal.aborted)
        setError(
          reason instanceof ImportError
            ? reason.message
            : 'Unable to read the logo. Select an accessible local file.',
        )
    } finally {
      if (pending.current === request) {
        pending.current = null
        setLoading(false)
      }
    }
  }

  const navigate = useCallback(
    (type: 'undo' | 'redo') => {
      cancelImport()
      dispatch({ type })
    },
    [cancelImport],
  )

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.isComposing
      )
        return
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest('.export-dialog, .removal-dialog') ||
          event.target.closest(
            'textarea,input[type=text],input:not([type]),select',
          ))
      )
        return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      event.preventDefault()
      navigate(key === 'y' || event.shiftKey ? 'redo' : 'undo')
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [navigate])

  const logo = useMemo<LogoWatermarkSettings>(
    () => ({ ...logoDraft, asset }),
    [logoDraft, asset],
  )
  return {
    watermark: mode === 'text' ? text : logo,
    exportMark(id: number) {
      const draft = settingsFor(present, id)
      return draft[draft.mode]
    },
    text,
    logo,
    loading,
    error,
    chooseLogo,
    removeLogo() {
      cancelImport()
      edit({ type: 'file', file: null })
    },
    setMode(mode: WatermarkSettings['kind']) {
      edit({ type: 'mode', mode })
    },
    updateText(changes: TextChanges) {
      edit({ type: 'text', changes })
    },
    updateLogo(changes: LogoChanges) {
      edit({ type: 'logo', changes })
    },
    reset() {
      edit({ type: 'reset' })
    },
    historyAction: dispatch,
    canUndo: !history.start && history.past.length > 0,
    canRedo: !history.start && history.future.length > 0,
    undo: () => navigate('undo'),
    redo: () => navigate('redo'),
    custom,
    hasPhoto: activeId !== null,
    hasOverrides: present.overrides.size > 0,
    toggleOverride() {
      cancelImport()
      edit({ type: 'override' })
    },
    applyAll() {
      cancelImport()
      edit({ type: 'applyAll' })
    },
  }
}

type WatermarkSession = ReturnType<typeof useWatermarkSession>

export const WatermarkContext = createContext<WatermarkSession | null>(null)

export function useWatermark() {
  const session = useContext(WatermarkContext)
  if (!session) throw new Error('Missing editor watermark session.')
  return session
}
