export type ElementType = 'text' | 'image'

export type DesignElement = {
  id: string
  type: ElementType
  content: string
  x: number
  y: number
  scale: number
  rotation: number
  font: string
  color: string
  fontSize?: number
  fontStyle?: string
  align?: 'left' | 'center' | 'right'
  opacity?: number
  width?: number
}

export type SectionDesign = { color: string; elements: DesignElement[] }

export type ConfigSchema = {
  productId: string
  sections: Record<string, SectionDesign>
  options: Record<string, string | number | boolean>
}

export type ProductSection = {
  id: string
  label: string
  meshNames: string[]
  materialNames?: string[]
  splitRule?: { normalY: 'lessThanAbs' | 'greaterOrEqual'; threshold: number; fallback?: boolean }
  textureSize: { width: number; height: number }
}

export type ProductDefinition = {
  id: string
  label: string
  modelUrl: string
  models?: Record<string, string>
  sections: ProductSection[]
  options: Record<string, { label: string; values: string[] }>
  textureAreas: Record<string, string>
  pricingRuleIds: string[]
}
