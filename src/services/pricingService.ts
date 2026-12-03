import type { ConfigSchema } from '../core/types'
import { canopyPricing } from '../products/canopy'

export type PriceBreakdown = { basePrice: number; optionsPrice: number; customizationFees: { label: string; amount: number }[]; total: number; currency: string }
export interface PricingService { quote(config: ConfigSchema): Promise<PriceBreakdown> }
export function calculatePrice(config: ConfigSchema): PriceBreakdown {
  const size = String(config.options.size), frame = String(config.options.frame), variant = canopyPricing.variants[size as keyof typeof canopyPricing.variants] ?? canopyPricing.variants['5.5 m']
  const fees: PriceBreakdown['customizationFees'] = []
  let texts = 0, images = 0, printed = 0
  Object.values(config.sections).forEach((section) => { if (section.elements.length) printed++; section.elements.forEach((element) => element.type === 'text' ? texts++ : images++) })
  if (texts) fees.push({ label: `${texts} text element${texts === 1 ? '' : 's'}`, amount: texts * canopyPricing.textElementFee })
  if (images) fees.push({ label: `${images} image upload${images === 1 ? '' : 's'}`, amount: images * canopyPricing.imageUploadFee })
  if (printed) fees.push({ label: `${printed} printed section${printed === 1 ? '' : 's'}`, amount: printed * canopyPricing.printedSectionFee })
  const optionsPrice = canopyPricing.frameColorFees[frame as keyof typeof canopyPricing.frameColorFees] ?? 0
  const total = variant.basePrice + optionsPrice + fees.reduce((sum, fee) => sum + fee.amount, 0)
  return { basePrice: variant.basePrice, optionsPrice, customizationFees: fees, total, currency: canopyPricing.currency }
}
export const localPricingService: PricingService = { quote: async (config) => { await new Promise((r) => setTimeout(r, 250)); return calculatePrice(config) } }
export const pricingService: PricingService = { quote: async (config) => { try { const response = await fetch('/api/price', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(config) }); if (!response.ok) throw new Error('Price API unavailable'); return response.json() as Promise<PriceBreakdown> } catch { return localPricingService.quote(config) } } }
