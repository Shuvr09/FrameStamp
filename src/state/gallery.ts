import type { ImageItem } from '../types/ImageItem.ts'

type GalleryState = {
  items: ImageItem[]
  activeId: number | null
  selected: ReadonlySet<number>
}

export const emptyGallery: GalleryState = {
  items: [],
  activeId: null,
  selected: new Set(),
}

type Action =
  | { type: 'add'; item: ImageItem }
  | { type: 'activate' | 'toggle' | 'remove'; id: number }
  | { type: 'toggleAll' | 'removeSelected' | 'clear' }

export function galleryReducer(
  state: GalleryState,
  action: Action,
): GalleryState {
  const { items, activeId, selected } = state
  switch (action.type) {
    case 'add':
      return {
        ...state,
        items: [...items, action.item],
        activeId: activeId ?? action.item.id,
      }
    case 'activate':
      return { ...state, activeId: action.id }
    case 'toggle': {
      const next = new Set(selected)
      if (!next.delete(action.id)) next.add(action.id)
      return { ...state, selected: next }
    }
    case 'toggleAll':
      return {
        ...state,
        selected: new Set(
          selected.size === items.length ? [] : items.map((item) => item.id),
        ),
      }
    case 'remove':
    case 'removeSelected': {
      const removing =
        action.type === 'remove' ? new Set([action.id]) : selected
      const remaining = items.filter((item) => !removing.has(item.id))
      if (!remaining.length) return emptyGallery
      // Prefer the next surviving neighbour, or the previous one at the end.
      const activeIndex = items.findIndex((item) => item.id === activeId)
      const next =
        items.slice(activeIndex).find((item) => !removing.has(item.id)) ??
        remaining[remaining.length - 1]
      return {
        items: remaining,
        activeId: next.id,
        selected: new Set([...selected].filter((id) => !removing.has(id))),
      }
    }
    case 'clear':
      return emptyGallery
  }
}
