# Canopy configurator

Production: https://vertical3d-six.vercel.app

React configurator for a confidential canopy product family. **3D models are confidential and must not be redistributed.**

## Stack

React, TypeScript, Vite, React Three Fiber/Drei/Three.js, Zustand, react-konva, jsPDF, Playwright, and Vercel Functions.

## Architecture

```text
Konva editor ──> Zustand ConfigSchema ──> pricing / PDF / cart
     │                    │
     └ CanvasTexture <────┘
              │
        R3F GLB viewer
```

```text
src/core        types and persisted store
src/products    product definitions and pricing rules
src/editor2d    Konva design editor
src/viewer3d    GLB split, UVs, CanvasTexture viewer
src/services    pricing, Shopify bridge, PDF
api             Vercel price function
public          embed host demo and confidential models (ignored)
```

## Configuration

```json
{"productId":"canopy","sections":{"roof":{"color":"#fff","elements":[{"id":"a","type":"text","content":"TOP","x":512,"y":400,"scale":1,"rotation":0,"font":"Arial","color":"#111"}]}},"options":{"size":"5.5 m","frame":"aluminium"}}
```

Zustand is the only configuration authority. Konva produces a 1024² canvas, mapped to GLB UVs through a reused Three `CanvasTexture`; UV islands and geometry splitting distinguish roof and valance.

## Local use

```bash
npm install
npm run dev
npm run build
node scripts/smoke-test.mjs
```

Use `/host-demo.html` to test the embedded flow. The iframe uses `?embed=1`, posts `configurator:resize`, and the host sets its height.

```html
<iframe id="configurator" src="https://your-domain/?embed=1" scrolling="no"></iframe>
<script>addEventListener('message', e => { if(e.data?.type==='configurator:resize') document.querySelector('#configurator').style.height=e.data.height+'px'; if(e.data?.type==='configurator:add-to-cart') fetch('/cart/add.js',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(e.data.line)}) })</script>
```

## Pricing

`POST /api/price` accepts ConfigSchema and returns:

```json
{"basePrice":599,"optionsPrice":0,"customizationFees":[{"label":"1 text element","amount":12}],"total":646,"currency":"USD"}
```

Rules belong in `src/products/canopy.ts`. `pricingService` falls back locally in Vite; replace its interface implementation with a real endpoint without changing UI code.

## Shopify and PDF

The cart bridge posts `{variantId, quantity, price, properties}` to the parent. Properties carry configuration JSON, configuration ID, preview image and PDF URL. Never trust client price: verify server-side with a Shopify Function or draft order. Attach production PDFs through an order metafield or Shopify Files API.

`pdfService` returns a Blob and produces production previews, element details, selections, and price data.

## Add products

Create a product definition in `src/products/`, register its models, printable mesh/material mapping, normal split rules, section texture areas, options, and pricing. The components read definitions rather than hard-coded mesh names.

## Performance and tradeoffs

Viewer/editor are lazy chunks. Only the selected GLB is requested, canvas updates are rAF-throttled, DPR caps at 2 desktop/1.5 mobile, and scene resources dispose on replacement. UV island placement is triangle-based; complex seams may need authored UV regions. Local mock pricing/cart are not production payment systems.

## Deploy to Vercel

```bash
npm i -g vercel
vercel login
vercel
vercel --prod
```

`vercel.json` provides SPA fallback and `api/price.ts`; `.vercelignore` intentionally does not ignore `public/models`.
