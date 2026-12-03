import type { ConfigSchema, ProductDefinition } from '../core/types'

/** Replace meshNames with the real GLB node names once they are available. */
export const canopy: ProductDefinition = {
  id: 'canopy',
  label: 'Custom Canopy',
  // The downloaded assets are complete size variants, not components to overlap.
  modelUrl: '/models/Tent_5_5.glb',
  models: {
    '5.5 m': '/models/Tent_5_5.glb',
    '6.5 m': '/models/Tent 6.5_6.5.glb',
    '8 m': '/models/Tent_8_8.glb',
  },
  sections: [
    // `fabric_Mat` is one mesh. Its near-horizontal triangles are roof; vertical triangles are valance.
    { id: 'roof', label: 'Roof', meshNames: ['fabric'], materialNames: ['fabric_Mat'], splitRule: { normalY: 'greaterOrEqual', threshold: 0.5, fallback: true }, textureSize: { width: 1024, height: 1024 } },
    { id: 'valance', label: 'Valance', meshNames: ['fabric'], materialNames: ['fabric_Mat'], splitRule: { normalY: 'lessThanAbs', threshold: 0.5 }, textureSize: { width: 1024, height: 1024 } },
  ],
  options: { size: { label: 'Size', values: ['5.5 m', '6.5 m', '8 m'] }, frame: { label: 'Frame', values: ['aluminium', 'steel'] } },
  textureAreas: { roof: 'top', valance: 'side' },
  pricingRuleIds: [],
}

export const initialCanopyConfig: ConfigSchema = {
  productId: canopy.id,
  sections: Object.fromEntries(canopy.sections.map((section) => [section.id, { color: '#ffffff', elements: [] }])),
  options: { size: '5.5 m', frame: 'aluminium' },
}
