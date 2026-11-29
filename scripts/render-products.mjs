/**
 * Gera as imagens do catálogo a partir do modelo 3D.
 * Requer o servidor de desenvolvimento rodando (npm run dev) e o Chrome.
 *   node scripts/render-products.mjs [http://127.0.0.1:5173] [slug...]
 * Saída: public/renders/<slug>__<angulo>.webp e <slug>__f-<sabor>.webp
 */
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'

const base = process.argv[2] ?? 'http://127.0.0.1:5173'
const only = process.argv.slice(3)
const out = new URL('../public/renders/', import.meta.url).pathname
mkdirSync(out, { recursive: true })

// lê slugs, sabores e tamanhos direto do arquivo de dados
const src = readFileSync(new URL('../src/data/products.ts', import.meta.url), 'utf8')
const flavorIds = Object.fromEntries([...src.matchAll(/(\w+): \{ id: '([\w-]+)'/g)].map((m) => [m[1], m[2]]))
const jobs = []
for (const block of src.split(/\n  \{\n    slug: /).slice(1)) {
  const slug = block.match(/^'([\w-]+)'/)[1]
  if (only.length && !only.includes(slug)) continue
  const flv = block.match(/flavors: \[([^\]]*)\]/)[1]
  const ids = [...flv.matchAll(/F\.(\w+)/g)].map((m) => flavorIds[m[1]])
  const literal = [...flv.matchAll(/id: '([\w-]+)'/g)].map((m) => m[1])
  const flavors = ids.length ? ids : literal
  for (const angle of ['frente', 'lado', 'tabela', 'tampa']) jobs.push({ slug, angle, name: `${slug}__${angle}` })
  for (const f of flavors) jobs.push({ slug, angle: 'frente', flavor: f, name: `${slug}__f-${f}` })
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
})
const PX = 900
async function worker(queue) {
  const page = await browser.newPage({ viewport: { width: PX, height: PX } })
  for (let job = queue.shift(); job; job = queue.shift()) {
    const q = new URLSearchParams({ slug: job.slug, angle: job.angle, px: PX })
    if (job.flavor) q.set('flavor', job.flavor)
    let ok = false
    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        await page.goto('about:blank')
        await page.goto(`${base}/#/__render?${q}`)
        await page.waitForFunction(() => window.__renderReady === true, null, { timeout: 45000 })
        ok = true
      } catch (e) {
        console.warn('tentando de novo', job.name, e.message.split('\n')[0])
      }
    }
    if (!ok) { console.error('falhou', job.name); continue }
    const png = `/tmp/${job.name}.png`
    await page.locator('#render canvas').screenshot({ path: png, omitBackground: true })
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${out}${job.name}.webp', 'WEBP', quality=84, method=6)`])
    console.log('ok', job.name)
  }
  await page.close()
}
const force = process.env.FORCE === '1'
const queue = jobs.filter((j) => force || !existsSync(`${out}${j.name}.webp`))
console.log(queue.length, 'de', jobs.length, 'imagens a gerar')
await Promise.all([worker(queue), worker(queue)])
await browser.close()
