import { jsPDF } from 'jspdf'
import type { ConfigSchema } from '../core/types'
import type { PriceBreakdown } from './pricingService'
import { canopy } from '../products/canopy'

export async function createProductionPdf(config: ConfigSchema, configurationId: string, price: PriceBreakdown, previews: Record<string, HTMLCanvasElement>, viewer?: HTMLCanvasElement): Promise<Blob> {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' }); let y = 42
  pdf.setFontSize(18); pdf.text('Canopy production summary', 40, y); y += 22
  pdf.setFontSize(10); pdf.text(`Product: ${canopy.label}   Size: ${String(config.options.size)}`, 40, y); y += 15; pdf.text(`Configuration: ${configurationId}   Date: ${new Date().toLocaleDateString()}`, 40, y); y += 20
  pdf.setFontSize(12); pdf.text('Selections', 40, y); y += 14; pdf.setFontSize(9); Object.entries(config.options).forEach(([key, value]) => { pdf.text(`${key}: ${String(value)}`, 48, y); y += 12 })
  y += 4; pdf.setFontSize(12); pdf.text('Price breakdown', 40, y); y += 14; pdf.setFontSize(9); pdf.text(`Base: ${price.currency} ${price.basePrice.toFixed(2)} | Options: ${price.optionsPrice.toFixed(2)} | Total: ${price.total.toFixed(2)}`, 48, y); y += 12; price.customizationFees.forEach((fee) => { pdf.text(`${fee.label}: ${fee.amount.toFixed(2)}`, 48, y); y += 11 })
  for (const [sectionId, canvas] of Object.entries(previews)) { if (y > 620) { pdf.addPage(); y = 42 } pdf.setFontSize(12); pdf.text(`${sectionId} design`, 40, y); y += 6; pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 40, y, 150, 150); y += 160 }
  if (viewer) { if (y > 570) { pdf.addPage(); y = 42 } pdf.setFontSize(12); pdf.text('3D preview', 40, y); y += 6; pdf.addImage(viewer.toDataURL('image/png'), 'PNG', 40, y, 220, 160); y += 172 }
  if (y > 500) { pdf.addPage(); y = 42 } pdf.setFontSize(12); pdf.text('Element details', 40, y); y += 14; pdf.setFontSize(8); Object.entries(config.sections).forEach(([sectionId, section]) => section.elements.forEach((element) => { const line = `${sectionId}: ${element.type} ${element.type === 'text' ? element.content : '[image]'} | font ${element.font} ${element.color} | x:${element.x.toFixed(1)} y:${element.y.toFixed(1)} scale:${element.scale} rotation:${element.rotation}`; pdf.text(line.slice(0, 130), 40, y); y += 10; if (y > 790) { pdf.addPage(); y = 42 } }))
  return pdf.output('blob')
}
