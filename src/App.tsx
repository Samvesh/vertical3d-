import { lazy, Suspense, useCallback, useState } from 'react'
import type { UvTriangle } from './viewer3d/splitGeometry'
import { canopy } from './products/canopy'
import { useConfigStore } from './core/store'
import './app.css'

const Viewer = lazy(() => import('./viewer3d/Viewer').then((module) => ({ default: module.Viewer })))
const DesignEditor = lazy(() => import('./editor2d/DesignEditor').then((module) => ({ default: module.DesignEditor })))

export default function App() {
  const selected = useConfigStore((state) => state.selectedSectionId)
  const select = useConfigStore((state) => state.selectSection)
  const size = useConfigStore((state) => String(state.config.options.size))
  const setOption = useConfigStore((state) => state.setOption)
  const [textures, setTextures] = useState<Record<string, HTMLCanvasElement>>({})
  const [uvLayouts, setUvLayouts] = useState<Record<string, UvTriangle[]>>({})
  const [splitCounts, setSplitCounts] = useState<Record<string, number>>({})
  const onCanvasReady = useCallback((sectionId: string, canvas: HTMLCanvasElement) => setTextures((current) => current[sectionId] === canvas ? current : { ...current, [sectionId]: canvas }), [])
  const onUvLayout = useCallback((sectionId: string, triangles: UvTriangle[]) => setUvLayouts((current) => ({ ...current, [sectionId]: triangles })), [])
  const onSplit = useCallback((counts: Record<string, number>) => setSplitCounts(counts), [])
  return <main className="app-shell">
    <header><div><span className="eyebrow">PHASE 1</span><h1>{canopy.label}</h1></div><p>Design each printable panel and preview it live in 3D.</p></header>
    <div className="pickers"><nav aria-label="Canopy sections" className="section-picker">{canopy.sections.map((section) => <button key={section.id} className={selected === section.id ? 'active' : ''} onClick={() => select(section.id)}>{section.label}</button>)}</nav><label className="size-picker">Tent size <select value={size} onChange={(event) => setOption('size', event.target.value)}>{canopy.options.size.values.map((value) => <option key={value}>{value}</option>)}</select></label></div>
    <div className="workspace">
      <Suspense fallback={<div className="loading">Preparing 3D viewer…</div>}><Viewer textures={textures} onUvLayout={onUvLayout} onSplit={onSplit} /></Suspense>
      <Suspense fallback={<div className="loading">Preparing editor…</div>}><DesignEditor sectionId={selected} onCanvasReady={onCanvasReady} uvTriangles={uvLayouts[selected] ?? []} /></Suspense>
    </div>
  </main>
}
