import handler from '../api/price.ts'

let code = 0, payload: unknown
handler({ method: 'POST', body: { productId: 'canopy', sections: { roof: { color: '#fff', elements: [{ id: 'a', type: 'text', content: 'TOP', x: 1, y: 1, scale: 1, rotation: 0, font: 'Arial', color: '#111' }] }, valance: { color: '#fff', elements: [] } }, options: { size: '5.5 m', frame: 'aluminium' } } }, { setHeader: () => undefined, status: (next) => { code = next; return { json: (value) => { payload = value } } } })
if (code !== 200 || !payload || typeof payload !== 'object' || !('total' in payload)) throw new Error('Price handler did not return a quote')
console.log(JSON.stringify(payload))
