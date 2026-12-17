import { test, expect } from 'vitest'
import { emptyGallery, galleryReducer } from '../src/state/gallery.ts'
import {
  initialHistory,
  settingsFor,
  watermarkReducer,
} from '../src/state/watermarks.ts'
import type { ImageItem } from '../src/types/ImageItem.ts'

function item(id: number): ImageItem {
  const file = new File([String(id)], 'same.png', { type: 'image/png' })
  return {
    id,
    file,
    name: file.name,
    mimeType: 'image/png',
    width: 200,
    height: 300,
    size: file.size,
    thumbnail: new Blob(),
  }
}

test('removing a selected duplicate drops only its edits across gallery and history', () => {
  const one = galleryReducer(emptyGallery, { type: 'add', item: item(1) })
  const both = galleryReducer(one, { type: 'add', item: item(2) })
  const selected = galleryReducer(both, { type: 'toggle', id: 1 })
  const override = watermarkReducer(initialHistory, {
    type: 'edit',
    id: 1,
    edit: { type: 'override' },
  })
  const edited = watermarkReducer(override, {
    type: 'edit',
    id: 1,
    edit: { type: 'file', file: new File(['logo'], 'brand.png') },
  })
  const remaining = galleryReducer(selected, { type: 'removeSelected' })
  expect(remaining.activeId).toBe(2)
  expect(remaining.items).toEqual([both.items[1]])
  expect(remaining.selected.size).toBe(0)
  const history = watermarkReducer(edited, {
    type: 'prune',
    ids: new Set(remaining.items.map((i) => i.id)),
  })
  expect(settingsFor(history.present, remaining.activeId)).toBe(
    initialHistory.present.shared,
  )
  expect(history).toEqual(initialHistory)
  expect(galleryReducer(remaining, { type: 'clear' })).toBe(emptyGallery)
})
