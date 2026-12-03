import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ConfigSchema, DesignElement } from './types'
import { initialCanopyConfig } from '../products/canopy'

type ConfigStore = {
  config: ConfigSchema
  selectedSectionId: string
  history: History
  selectSection: (id: string) => void
  setSectionColor: (id: string, color: string) => void
  addElement: (sectionId: string, element: DesignElement) => void
  updateElement: (sectionId: string, elementId: string, patch: Partial<DesignElement>) => void
  removeElement: (sectionId: string, elementId: string) => void
  setOption: (id: string, value: string | number | boolean) => void
  duplicateElement: (sectionId: string, elementId: string) => void
  reorderElement: (sectionId: string, elementId: string, direction: -1 | 1) => void
  undo: (sectionId: string) => void
  redo: (sectionId: string) => void
  canUndo: (sectionId: string) => boolean
  canRedo: (sectionId: string) => boolean
}

type History = Record<string, { past: import('./types').SectionDesign[]; future: import('./types').SectionDesign[] }>
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const changed = (state: ConfigStore, sectionId: string, next: import('./types').SectionDesign) => {
  const current = state.config.sections[sectionId], history = (state as ConfigStore & { history?: History }).history ?? {}
  const item = history[sectionId] ?? { past: [], future: [] }
  return { config: { ...state.config, sections: { ...state.config.sections, [sectionId]: next } }, history: { ...history, [sectionId]: { past: [...item.past.slice(-49), clone(current)], future: [] } } }
}

export const useConfigStore = create<ConfigStore>()(persist((set, get) => ({
  config: initialCanopyConfig,
  selectedSectionId: 'roof',
  selectSection: (selectedSectionId) => set({ selectedSectionId }),
  history: {} as History,
  setSectionColor: (id, color) => set((state) => changed(state, id, { ...state.config.sections[id], color })),
  addElement: (sectionId, element) => set((state) => changed(state, sectionId, { ...state.config.sections[sectionId], elements: [...state.config.sections[sectionId].elements, element] })),
  updateElement: (sectionId, elementId, patch) => set((state) => changed(state, sectionId, { ...state.config.sections[sectionId], elements: state.config.sections[sectionId].elements.map((element) => element.id === elementId ? { ...element, ...patch } : element) })),
  removeElement: (sectionId, elementId) => set((state) => changed(state, sectionId, { ...state.config.sections[sectionId], elements: state.config.sections[sectionId].elements.filter((element) => element.id !== elementId) })),
  setOption: (id, value) => set((state) => ({ config: { ...state.config, options: { ...state.config.options, [id]: value } } })),
  duplicateElement: (sectionId, elementId) => set((state) => { const source = state.config.sections[sectionId].elements.find((item) => item.id === elementId); return source ? changed(state, sectionId, { ...state.config.sections[sectionId], elements: [...state.config.sections[sectionId].elements, { ...source, id: crypto.randomUUID(), x: source.x + 24, y: source.y + 24 }] }) : state }),
  reorderElement: (sectionId, elementId, direction) => set((state) => { const elements = [...state.config.sections[sectionId].elements], index = elements.findIndex((item) => item.id === elementId), target = index + direction; if (index < 0 || target < 0 || target >= elements.length) return state; [elements[index], elements[target]] = [elements[target], elements[index]]; return changed(state, sectionId, { ...state.config.sections[sectionId], elements }) }),
  undo: (sectionId) => set((state) => { const history = (state as ConfigStore & { history: History }).history, item = history[sectionId]; if (!item?.past.length) return state; const previous = item.past.at(-1)!; return { config: { ...state.config, sections: { ...state.config.sections, [sectionId]: previous } }, history: { ...history, [sectionId]: { past: item.past.slice(0, -1), future: [clone(state.config.sections[sectionId]), ...item.future] } } } }),
  redo: (sectionId) => set((state) => { const history = (state as ConfigStore & { history: History }).history, item = history[sectionId]; if (!item?.future.length) return state; const next = item.future[0]; return { config: { ...state.config, sections: { ...state.config.sections, [sectionId]: next } }, history: { ...history, [sectionId]: { past: [...item.past, clone(state.config.sections[sectionId])], future: item.future.slice(1) } } } }),
  canUndo: (sectionId) => Boolean(get().history[sectionId]?.past.length),
  canRedo: (sectionId) => Boolean(get().history[sectionId]?.future.length),
}), { name: 'canopy-config-v1', partialize: ({ config, selectedSectionId }) => ({ config, selectedSectionId }), merge: (persisted, current) => {
  const saved = persisted as Partial<ConfigStore>
  return { ...current, ...saved, config: { ...current.config, ...saved.config, sections: { ...current.config.sections, ...saved.config?.sections }, options: { ...current.config.options, ...saved.config?.options } } }
} }))
