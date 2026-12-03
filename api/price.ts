import { calculatePrice } from '../src/services/pricingService'

export default function handler(request: { method?: string; body: unknown }, response: { status: (code: number) => { json: (value: unknown) => void }; setHeader: (key: string, value: string) => void }) {
  if (request.method !== 'POST') { response.setHeader('Allow', 'POST'); return response.status(405).json({ error: 'Method not allowed' }) }
  try {
    const body = typeof request.body === 'string' ? JSON.parse(request.body) : request.body
    return response.status(200).json(calculatePrice(body as Parameters<typeof calculatePrice>[0]))
  } catch {
    return response.status(400).json({ error: 'Invalid configuration payload' })
  }
}
