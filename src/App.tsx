import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import type { UvTriangle } from './viewer3d/splitGeometry'
import { pricingService, type PriceBreakdown } from './services/pricingService'
import { mockShopifyService } from './services/shopifyService'
import { createProductionPdf } from './services/pdfService'
import { canopy } from './products/canopy'
import { ViewerErrorBoundary } from './viewer3d/ViewerErrorBoundary'
import { useConfigStore } from './core/store'
import './app.css'

const Viewer = lazy(() => import('./viewer3d/Viewer').then((module) => ({ default: module.Viewer })))
const DesignEditor = lazy(() => import('./editor2d/DesignEditor').then((module) => ({ default: module.DesignEditor })))

export default function App() {
  const selected = useConfigStore((state) => state.selectedSectionId)
  const select = useConfigStore((state) => state.selectSection)
  const size = useConfigStore((state) => String(state.config.options.size))
  const setOption = useConfigStore((state) => state.setOption)
  const config = useConfigStore((state) => state.config)
  const [textures, setTextures] = useState<Record<string, HTMLCanvasElement>>({})
  const [uvLayouts, setUvLayouts] = useState<Record<string, UvTriangle[]>>({})
  const [splitCounts, setSplitCounts] = useState<Record<string, number>>({})
  const [price, setPrice] = useState<PriceBreakdown | null>(null), [priceError, setPriceError] = useState<string | null>(null), [pricing, setPricing] = useState(true), [cartMessage, setCartMessage] = useState<string | null>(null)
  const configurationId = useMemo(() => crypto.randomUUID(), [])
  const embedded = new URLSearchParams(window.location.search).get('embed') === '1' || window.parent !== window
  const modelUrl = canopy.models?.[size] ?? canopy.modelUrl
  // The canvas object is deliberately reused; a shallow map update signals Three to set texture.needsUpdate.
  const onCanvasReady = useCallback((sectionId: string, canvas: HTMLCanvasElement) => setTextures((current) => ({ ...current, [sectionId]: canvas })), [])
  const onUvLayout = useCallback((sectionId: string, triangles: UvTriangle[]) => setUvLayouts((current) => ({ ...current, [sectionId]: triangles })), [])
  const onSplit = useCallback((counts: Record<string, number>) => setSplitCounts(counts), [])
  useEffect(() => { const timer = window.setTimeout(() => { setPricing(true); pricingService.quote(config).then(setPrice).catch((error: Error) => setPriceError(error.message)).finally(() => setPricing(false)) }, 300); return () => window.clearTimeout(timer) }, [config])
  useEffect(() => { if (!embedded) return; const notify = () => window.parent.postMessage({ type: 'configurator:resize', height: Math.ceil(document.documentElement.scrollHeight) }, '*'); const observer = new ResizeObserver(notify); observer.observe(document.documentElement); notify(); return () => observer.disconnect() }, [embedded])
  const downloadPdf = async () => { if (!price) return; const viewer = document.querySelector('.viewer canvas') as HTMLCanvasElement | null; const blob = await createProductionPdf(config, configurationId, price, textures, viewer ?? undefined); const url = URL.createObjectURL(blob), anchor = document.createElement('a'); anchor.href = url; anchor.download = `canopy-${configurationId}.pdf`; anchor.click(); URL.revokeObjectURL(url) }
  const addToCart = async () => { if (!price) return; const blob = await createProductionPdf(config, configurationId, price, textures, document.querySelector('.viewer canvas') as HTMLCanvasElement); const pdfUrl = URL.createObjectURL(blob); const previewImage = (document.querySelector('.viewer canvas') as HTMLCanvasElement | null)?.toDataURL('image/png'); await mockShopifyService.addToCart(config, price, { configurationId, previewImage, pdfUrl }); setCartMessage('Cart line sent to host page.') }
  return <main className={`app-shell${embedded ? ' embedded' : ''}`}>
    <header><div><span className="eyebrow">PHASE 1</span><h1>{canopy.label}</h1></div><p>Design each printable panel and preview it live in 3D.</p></header>
    <div className="pickers"><nav aria-label="Canopy sections" className="section-picker">{canopy.sections.map((section) => <button key={section.id} className={selected === section.id ? 'active' : ''} onClick={() => select(section.id)}>{section.label}</button>)}</nav><label className="size-picker">Tent size <select value={size} onChange={(event) => setOption('size', event.target.value)}>{canopy.options.size.values.map((value) => <option key={value}>{value}</option>)}</select></label></div>
    <div className="workspace">
      <ViewerErrorBoundary modelUrl={modelUrl}><Suspense fallback={<div className="loading">Preparing 3D viewer…</div>}><Viewer textures={textures} onUvLayout={onUvLayout} onSplit={onSplit} /></Suspense></ViewerErrorBoundary>
      <Suspense fallback={<div className="loading">Preparing editor…</div>}><DesignEditor sectionId={selected} onCanvasReady={onCanvasReady} uvTriangles={uvLayouts[selected] ?? []} /></Suspense>
    </div>
    <aside className="checkout-panel"><h2>Price</h2>{pricing && <p>Calculating…</p>}{priceError && <p role="alert">{priceError}</p>}{price && <><p className="price">{price.currency} {price.total.toFixed(2)}</p><p>Base: {price.basePrice.toFixed(2)}</p><p>Options: {price.optionsPrice.toFixed(2)}</p>{price.customizationFees.map((fee) => <p key={fee.label}>{fee.label}: {fee.amount.toFixed(2)}</p>)}<button onClick={downloadPdf}>Download production PDF</button><button className="cart-button" onClick={addToCart}>Add to cart — {price.currency} {price.total.toFixed(2)}</button>{cartMessage && <p>{cartMessage}</p>}</>}</aside>
  </main>
}
