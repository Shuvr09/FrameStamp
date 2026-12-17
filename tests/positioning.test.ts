import { test, expect } from 'vitest'
import {
  layoutWatermark,
  rotatedBounds,
} from '../src/image-processing/geometry.ts'
import {
  imagePoint,
  moveCenter,
  photoFrame,
  resizeCorner,
  rotationAt,
} from '../src/image-processing/interaction.ts'
import {
  defaultWatermark,
  defaultLogo,
  alignments,
} from '../src/types/rendering.ts'
import {
  initialHistory,
  settingsFor,
  watermarkReducer,
} from '../src/state/watermarks.ts'

const photo = { width: 1200, height: 800 }
const ink = { width: 4, height: 1 }
const mark = { ...defaultWatermark, position: { u: 0.5, v: 0.5 } }

test('pointer coordinates use the photo rectangle across letterbox, zoom, pan and orientation', () => {
  const view = { width: 632, height: 632 }
  const fitted = photoFrame(photo, view, 1, { x: 0, y: 0 })
  expect(fitted).toMatchObject({ left: 16, top: 116, width: 600, height: 400 })
  expect(imagePoint({ x: 466, y: 216 }, fitted, photo)).toEqual({
    x: 900,
    y: 200,
  })
  const zoomed = photoFrame(photo, view, 2, { x: -200, y: 50 })
  expect(imagePoint({ x: 416, y: 166 }, zoomed, photo)).toEqual({
    x: 900,
    y: 200,
  })
  const portrait = { width: 800, height: 1200 }
  const tall = photoFrame(portrait, view, 1, { x: 100, y: 20 })
  expect(tall.pan).toEqual({ x: 0, y: 0 })
  expect(imagePoint({ x: 216, y: 466 }, tall, portrait)).toEqual({
    x: 200,
    y: 900,
  })
  expect(() =>
    imagePoint({ x: 0, y: 0 }, { ...tall, width: 0 }, portrait),
  ).toThrow()
})

test('every rotated preset honors the requested margins for both modes', () => {
  for (const settings of [mark, defaultLogo]) {
    for (const [i, position] of alignments.entries()) {
      const plan = layoutWatermark(photo, ink, {
        ...settings,
        position,
        margin: 0.1,
        rotation: 32,
      })
      const aabb = rotatedBounds(plan, plan.radians)
      const xInset = 80 + aabb.width / 2,
        yInset = 80 + aabb.height / 2
      expect(plan.x).toBeCloseTo([xInset, 600, 1200 - xInset][i % 3])
      expect(plan.y).toBeCloseTo([yInset, 400, 800 - yInset][Math.floor(i / 3)])
    }
  }
})

test('snap axes independently, clamp rotated corners and allow only explicit overflow', () => {
  const rotated = { ...mark, rotation: 45 }
  const layout = layoutWatermark(photo, ink, rotated)
  expect(moveCenter(photo, layout, rotated, { x: 594, y: 320 }, 8)).toEqual({
    vertical: true,
    horizontal: false,
    position: { u: 0.5, v: 0.4 },
  })
  expect(moveCenter(photo, layout, rotated, { x: 300, y: 403 }, 8)).toEqual({
    vertical: false,
    horizontal: true,
    position: { u: 0.25, v: 0.5 },
  })
  const edge = { x: -200, y: 900 }
  const { position } = moveCenter(photo, layout, rotated, edge)
  const inset = 24 + 100 / Math.sqrt(2)
  expect(position.u * 1200).toBeCloseTo(inset)
  expect(position.v * 800).toBeCloseTo(800 - inset)
  expect(
    moveCenter(photo, layout, { ...rotated, allowOverflow: true }, edge)
      .position,
  ).toEqual({ u: 0, v: 1 })
})

test('corner resizing follows rotated axes, preserves proportions and fixes the opposite corner', () => {
  const rotated = { ...mark, rotation: 90 }
  const layout = layoutWatermark(photo, ink, rotated)
  const resize = resizeCorner(
    photo,
    layout,
    rotated,
    { x: 1, y: 1 },
    { x: -40, y: 160 },
  )
  expect(resize.size).toBeCloseTo(0.1)
  expect(resize.position).toEqual({ u: 580 / 1200, v: 480 / 800 })
  expect(rotationAt({ x: 0, y: 0 }, { x: 0, y: -5 }, { x: 5, y: 0 }, 120)).toBe(
    -150,
  )
})

test('a gesture records a single snapshot, cancellation preserves redo and a new edit branches', () => {
  let state = watermarkReducer(initialHistory, { type: 'begin' })
  for (const u of [0.25, 0.4, 0.5, 0.7])
    state = watermarkReducer(state, {
      type: 'edit',
      id: 1,
      edit: { type: 'text', changes: { position: { u, v: 0.5 } } },
    })
  state = watermarkReducer(state, { type: 'commit' })
  expect(state.past).toHaveLength(1)
  state = watermarkReducer(state, { type: 'undo' })
  expect(state.present.shared.text.position).toBe('Bottom right')
  state = watermarkReducer(state, { type: 'begin' })
  state = watermarkReducer(state, {
    type: 'edit',
    id: 1,
    edit: { type: 'text', changes: { rotation: 45 } },
  })
  state = watermarkReducer(state, { type: 'cancel' })
  expect(state.present.shared.text.rotation).toBe(0)
  state = watermarkReducer(state, { type: 'redo' })
  expect(state.present.shared.text.position).toEqual({ u: 0.7, v: 0.5 })
  state = watermarkReducer(state, { type: 'undo' })
  state = watermarkReducer(state, {
    type: 'edit',
    id: 1,
    edit: { type: 'text', changes: { opacity: 0.45 } },
  })
  expect(state.future).toHaveLength(0)
})

test('overrides isolate a photo, apply-all restores sharing and undo never revives a deleted override', () => {
  let state = watermarkReducer(initialHistory, {
    type: 'edit',
    id: 1,
    edit: { type: 'override' },
  })
  state = watermarkReducer(state, {
    type: 'edit',
    id: 1,
    edit: { type: 'mode', mode: 'logo' },
  })
  state = watermarkReducer(state, {
    type: 'edit',
    id: 1,
    edit: { type: 'logo', changes: { scale: 0.4 } },
  })
  state = watermarkReducer(state, {
    type: 'edit',
    id: 2,
    edit: { type: 'text', changes: { text: 'Shared' } },
  })
  expect(settingsFor(state.present, 1).mode).toBe('logo')
  expect(settingsFor(state.present, 2).mode).toBe('text')
  expect(settingsFor(state.present, 3).text.text).toBe('Shared')
  state = watermarkReducer(state, {
    type: 'edit',
    id: 1,
    edit: { type: 'applyAll' },
  })
  expect(state.present.overrides.size).toBe(0)
  expect(settingsFor(state.present, 2).logo.scale).toBe(0.4)
  state = watermarkReducer(state, { type: 'undo' })
  expect(settingsFor(state.present, 2).text.text).toBe('Shared')
  expect(settingsFor(state.present, 1).mode).toBe('logo')
  state = watermarkReducer(state, { type: 'prune', ids: new Set([2]) })
  expect(state.past).toHaveLength(1)
  expect(state.future).toHaveLength(1)
  expect(
    [state.present, ...state.past, ...state.future].every(
      (s) => !s.overrides.has(1),
    ),
  ).toBe(true)
})
