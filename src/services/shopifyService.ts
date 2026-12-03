import { canopyPricing } from '../products/canopy'
import type { ConfigSchema } from '../core/types'
import type { PriceBreakdown } from './pricingService'
export type CartLine = { variantId: string; quantity: number; price: number; properties: { configuration: string; configurationId: string; previewImage?: string; pdfUrl?: string } }
export interface ShopifyService { addToCart(config: ConfigSchema, price: PriceBreakdown, extras: { configurationId: string; previewImage?: string; pdfUrl?: string }): Promise<CartLine> }
export const mockShopifyService: ShopifyService = { addToCart: async (config, price, extras) => { const variantId = canopyPricing.variants[String(config.options.size) as keyof typeof canopyPricing.variants]?.variantId ?? 'tent-5-5'; const line: CartLine = { variantId, quantity: 1, price: price.total, properties: { configuration: JSON.stringify(config), ...extras } }; window.parent.postMessage({ type: 'configurator:add-to-cart', line }, '*'); return line } }
