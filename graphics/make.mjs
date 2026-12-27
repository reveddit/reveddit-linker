// Takes the store screenshots, graphics/shot-*.png, from shot.html, with the built linker loaded, as its own script draws
// the buttons on old Reddit. Nothing is asked of the internet.   PLAYWRIGHT=<folder with playwright> node graphics/make.mjs
import fs from 'fs'
import os from 'os'
import path from 'path'
import { createRequire } from 'module'
const here = import.meta.dirname, linker = path.join(here, '..', 'dist-chrome')
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT || here, 'x.js'))('playwright')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'linker-shots-'))
const context = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: true, viewport: { width: 1280, height: 800 }, args: [`--disable-extensions-except=${linker}`, `--load-extension=${linker}`] })
const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }
await context.route('**/*', route => {
    const file = path.join(here, '..', new URL(route.request().url()).pathname)
    return fs.existsSync(file) ? route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] }) : route.abort()
})
for (const [i, name] of ['switch', 'menu', 'old'].entries()) {
    const page = await context.newPage()
    await page.goto('https://old.reddit.com/graphics/shot.html')
    await page.evaluate(async name => {
        document.body.className = name
        await document.fonts.load('700 1em Inter')
        await Promise.all([...document.images].map(image => image.decode()))
    }, name)
    if (name === 'old') await page.getByText('reveddit', { exact: true }).last().waitFor()
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(here, `shot-${i + 1}-${name}.png`), animations: 'disabled' })
    if (name === 'old') console.log('the linker\'s own buttons:', (await page.locator('ul.buttons').evaluateAll(all => all.map(u => u.innerText.replace(/\s+/g, ' ')))).join(' | '), '->', await page.locator('ul.buttons a').first().getAttribute('href'))
    await page.close()
}
await context.close()
fs.rmSync(profile, { recursive: true, force: true })
