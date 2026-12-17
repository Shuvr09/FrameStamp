import {
  defaultLogo,
  defaultWatermark,
  type TextWatermarkSettings,
  type LogoDraft,
} from '../types/rendering.ts'

// History owns immutable settings and File references, never decoded surfaces.
type Draft = {
  readonly mode: 'text' | 'logo'
  readonly text: TextWatermarkSettings
  readonly logo: LogoDraft
}
type Settings = {
  shared: Draft
  overrides: ReadonlyMap<number, Draft>
}
type History = {
  past: Settings[]
  present: Settings
  future: Settings[]
  start: Settings | null
}
const { kind, scale, rotation, opacity, position, margin, allowOverflow } =
  defaultLogo
const logoDefaults: LogoDraft = {
  kind,
  scale,
  rotation,
  opacity,
  position,
  margin,
  allowOverflow,
  file: null,
}
export const initialHistory: History = {
  past: [],
  future: [],
  start: null,
  present: {
    shared: { mode: 'text', text: defaultWatermark, logo: logoDefaults },
    overrides: new Map(),
  },
}

export type TextChanges = Partial<Omit<TextWatermarkSettings, 'kind'>>
export type LogoChanges = Partial<Omit<LogoDraft, 'kind' | 'file'>>

type DraftEdit =
  | { type: 'mode'; mode: Draft['mode'] }
  | { type: 'text'; changes: TextChanges }
  | { type: 'logo'; changes: LogoChanges }
  | { type: 'file'; file: File | null }
  | { type: 'reset' }

export type Edit = DraftEdit | { type: 'override' } | { type: 'applyAll' }

type Action =
  | { type: 'begin' | 'commit' | 'cancel' | 'undo' | 'redo' }
  | { type: 'edit'; id: number | null; edit: Edit }
  | { type: 'prune'; ids: ReadonlySet<number> }

export function settingsFor(state: Settings, id: number | null) {
  return (id === null ? undefined : state.overrides.get(id)) ?? state.shared
}

function changeDraft(draft: Draft, edit: DraftEdit): Draft {
  switch (edit.type) {
    case 'mode':
      return edit.mode === draft.mode ? draft : { ...draft, mode: edit.mode }
    case 'text':
      return { ...draft, text: { ...draft.text, ...edit.changes } }
    case 'logo':
      return { ...draft, logo: { ...draft.logo, ...edit.changes } }
    case 'file':
      return { ...draft, logo: { ...draft.logo, file: edit.file } }
    case 'reset':
      return draft.mode === 'text'
        ? { ...draft, text: defaultWatermark }
        : { ...draft, logo: { ...logoDefaults, file: draft.logo.file } }
  }
}

function applyEdit(state: Settings, id: number | null, edit: Edit): Settings {
  const draft = settingsFor(state, id)
  if (edit.type === 'applyAll')
    return state.overrides.size
      ? { shared: draft, overrides: new Map() }
      : state
  if (edit.type === 'override' || (id !== null && state.overrides.has(id))) {
    if (id === null) return state
    const overrides = new Map(state.overrides)
    if (edit.type === 'override') {
      if (!overrides.delete(id)) overrides.set(id, draft)
    } else {
      const next = changeDraft(draft, edit)
      if (next === draft) return state
      overrides.set(id, next)
    }
    return { ...state, overrides }
  }
  const shared = changeDraft(draft, edit)
  return shared === draft ? state : { ...state, shared }
}

const historyLimit = 50

function sameDrafts(a: Settings, b: Settings) {
  if (a.shared !== b.shared || a.overrides.size !== b.overrides.size)
    return false
  for (const [id, draft] of a.overrides)
    if (b.overrides.get(id) !== draft) return false
  return true
}

function record(state: History, before: Settings, present: Settings): History {
  return {
    past: [...state.past, before].slice(-historyLimit),
    present,
    future: [],
    start: null,
  }
}

export function watermarkReducer(state: History, action: Action): History {
  const { past, present, future, start } = state
  switch (action.type) {
    case 'edit': {
      const next = applyEdit(present, action.id, action.edit)
      if (next === present) return state
      return start ? { ...state, present: next } : record(state, present, next)
    }
    case 'begin':
      return start ? state : { ...state, start: present }
    case 'cancel':
      return start ? { ...state, present: start, start: null } : state
    case 'commit':
      return start && start !== present
        ? record(state, start, present)
        : { ...state, start: null }
    case 'undo': {
      const prior = past.at(-1)
      return prior && !start
        ? {
            past: past.slice(0, -1),
            present: prior,
            future: [present, ...future],
            start: null,
          }
        : state
    }
    case 'redo':
      return future.length && !start
        ? {
            past: [...past, present],
            present: future[0],
            future: future.slice(1),
            start: null,
          }
        : state
    case 'prune': {
      // Gallery removal is independent of watermark undo. Never resurrect a removed photo.
      const prune = (snapshot: Settings) => {
        const overrides = new Map(
          [...snapshot.overrides].filter(([id]) => action.ids.has(id)),
        )
        return overrides.size === snapshot.overrides.size
          ? snapshot
          : { ...snapshot, overrides }
      }
      // Drop steps that only changed a deleted photo. Keep the nearest
      // meaningful snapshot on either side of the current transaction.
      const current = prune(present)
      const before = start && prune(start)
      const base = before ?? current
      return {
        past: past
          .map(prune)
          .filter((item, i, list) => !sameDrafts(item, list[i + 1] ?? base)),
        present: before && sameDrafts(before, current) ? before : current,
        future: future
          .map(prune)
          .filter((item, i, list) => !sameDrafts(item, list[i - 1] ?? base)),
        start: before,
      }
    }
  }
}
