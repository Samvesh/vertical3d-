import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const port = Number(process.env.ORIENTATION_PORT ?? 5173), base = `http://127.0.0.1:${port}`
const server = process.env.ORIENTATION_PORT ? null : spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore', cwd: process.cwd() })
const waitForServer = async () => { for (let i = 0; i < 40; i++) { try { await fetch(base); return } catch { await new Promise((r) => setTimeout(r, 250)) } } throw new Error('Vite server did not start') }
try {
  await mkdir('screenshots', { recursive: true }); await waitForServer()
  const browser = await chromium.launch({ headless: true }), page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.goto(base); await page.getByRole('button', { name: 'Add text' }).click(); await page.locator('.properties input').first().fill('TOP'); await page.getByRole('button', { name: 'Valance' }).click(); await page.getByRole('button', { name: 'Add text' }).click(); await page.locator('.properties input').first().fill('VAL')
  for (const size of ['5.5 m', '6.5 m', '8 m']) { await page.locator('.size-picker select').selectOption({ label: size }); await page.waitForTimeout(700); const viewer = page.locator('.viewer'); await viewer.screenshot({ path: `screenshots/${size.replaceAll(' ', '_')}-front.png` }); const box = await viewer.boundingBox(); if (box) await page.mouse.move(box.x + box.width * .6, box.y + box.height * .5), await page.mouse.down(), await page.mouse.move(box.x + box.width * .3, box.y + box.height * .5, { steps: 12 }), await page.mouse.up(); await page.waitForTimeout(300); await viewer.screenshot({ path: `screenshots/${size.replaceAll(' ', '_')}-angle.png` }) }
  await browser.close(); console.log('Saved 6 orientation screenshots in screenshots/.')
} finally { server?.kill() }
