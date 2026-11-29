import * as THREE from 'three'
import type { Flavor, Product, Size } from '../data/products'

/**
 * Rótulos desenhados em canvas 2D e aplicados como textura na embalagem 3D.
 * Assim o rótulo é sempre nítido, fiel aos dados do produto e troca de sabor
 * sem precisar de novas imagens. Para uma marca real, substitua por arte
 * final aprovada (PNG/WebP) mantendo as mesmas proporções.
 */

export const FONT = "'Archivo Variable', 'Archivo', system-ui, sans-serif"

/** Proporção altura/circunferência de cada área de rótulo (ver Packaging.tsx) */
export const LABEL_GEOMETRY = {
  tub: { radius: 1.0, height: 1.3 },
  bottle: { radius: 0.62, height: 0.94 },
  shaker: { radius: 0.8, height: 2.2 },
} as const

type Stretch = 'extra-condensed' | 'condensed' | 'normal' | 'semi-expanded' | 'expanded'

type Ctx = CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string }

function setFont(ctx: Ctx, weight: number, px: number, stretch: Stretch = 'normal', tracking = 0) {
  ctx.font = `${weight} ${px}px ${FONT}`
  if ('fontStretch' in ctx) ctx.fontStretch = stretch
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking}px`
}

/** Desenha o texto encaixado na largura máxima, comprimindo na horizontal se preciso. */
function fitText(ctx: Ctx, text: string, x: number, y: number, maxW: number, align: CanvasTextAlign = 'center') {
  const w = ctx.measureText(text).width
  const s = w > maxW ? maxW / w : 1
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, 1)
  ctx.textAlign = align
  ctx.fillText(text, 0, 0)
  ctx.restore()
  return w * s
}

function wrap(ctx: Ctx, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 12) {
  const words = text.split(' ')
  let line = ''
  let lines = 0
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y)
      y += lh
      line = w
      if (++lines >= maxLines) return y
    } else line = test
  }
  if (line) {
    ctx.fillText(line, x, y)
    y += lh
  }
  return y
}

/** A marca: ÍMPETO com o acento agudo desenhado como uma barra inclinada. */
function wordmark(ctx: Ctx, cx: number, baseline: number, px: number, color: string, accent: string) {
  setFont(ctx, 800, px, 'expanded', px * 0.06)
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const text = 'IMPETO'
  const w = ctx.measureText(text).width
  ctx.fillText(text, cx, baseline)
  // acento sobre o I
  ctx.save()
  const ix = cx - w / 2 + px * 0.18
  ctx.translate(ix, baseline - px * 0.86)
  ctx.rotate(-0.95)
  ctx.fillStyle = accent
  ctx.fillRect(0, -px * 0.06, px * 0.36, px * 0.13)
  ctx.restore()
  return w
}

function hexLum(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export interface LabelInput {
  product: Product
  flavor: Flavor
  size: Size
  pack: Product['pack']
}

export function drawLabel({ product, flavor, size, pack }: LabelInput): HTMLCanvasElement {
  const geo = LABEL_GEOMETRY[product.shape]
  const W = product.shape === 'tub' ? 2560 : 2048
  const H = Math.round((W * geo.height) / (2 * Math.PI * geo.radius))
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d') as Ctx
  const ink = pack.ink
  const bg = pack.label

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  if (product.shape === 'shaker') {
    drawShaker(ctx, W, H, pack)
    return canvas
  }

  const u = H / 530 // unidade relativa à altura de referência
  const cx = W / 2
  const panelW = W * 0.29
  const left = cx - panelW / 2

  // Barra inclinada da marca (o "acento") atravessando o painel frontal
  const slash = new Path2D()
  slash.moveTo(left - 90 * u, H)
  slash.lineTo(left + 40 * u, H)
  slash.lineTo(left + 250 * u, 0)
  slash.lineTo(left + 120 * u, 0)
  slash.closePath()
  ctx.fillStyle = pack.accent
  ctx.fill(slash)

  // Topo (marca) e nome do produto em condensada pesada
  const lines = product.labelLines
  const nameTop = 92 * u
  const nameBottom = 382 * u
  const lineH = (nameBottom - nameTop) / lines.length
  const fontPx = Math.min(lineH * 1.12, 190 * u)
  const drawHead = (color: string, accent: string) => {
    wordmark(ctx, cx, 62 * u, 46 * u, color, accent)
    ctx.fillStyle = color
    ctx.textBaseline = 'alphabetic'
    lines.forEach((ln, i) => {
      setFont(ctx, 900, fontPx, 'extra-condensed', -fontPx * 0.01)
      fitText(ctx, ln, cx, nameTop + lineH * (i + 1) - lineH * 0.08, panelW * 0.86)
    })
  }
  drawHead(ink, pack.accent === bg ? ink : pack.accent)
  // onde o texto cruza a barra, ele troca de cor (vazado), como na impressão real
  const knock = hexLum(pack.accent) > 0.5 ? '#1B1D21' : '#EEEFEA'
  ctx.save()
  ctx.clip(slash)
  drawHead(knock, knock)
  ctx.restore()

  // Faixa de sabor
  const bandY = 398 * u
  const bandH = 54 * u
  ctx.fillStyle = flavor.swatch
  ctx.fillRect(left + panelW * 0.04, bandY, panelW * 0.92, bandH)
  ctx.fillStyle = hexLum(flavor.swatch) > 0.5 ? '#1B1D21' : '#EEEFEA'
  setFont(ctx, 650, 30 * u, 'semi-expanded', 0.5 * u)
  ctx.textBaseline = 'middle'
  const flavorText = flavor.id === 'sem-sabor' ? 'Sem sabor' : `Sabor ${flavor.name.toLowerCase()}`
  fitText(ctx, flavorText, left + panelW * 0.07, bandY + bandH / 2 + 1, panelW * 0.6, 'left')
  if (product.category === 'pre-treino') {
    const caf = product.slug === 'pre-treino' ? '200 mg de cafeína' : 'Sem cafeína'
    fitText(ctx, caf, left + panelW * 0.93, bandY + bandH / 2 + 1, panelW * 0.4, 'right')
  }

  // Rodapé do painel: peso e porções
  ctx.textBaseline = 'alphabetic'
  setFont(ctx, 800, 44 * u, 'normal')
  ctx.fillStyle = ink
  fitText(ctx, size.label, left + panelW * 0.04, 512 * u, panelW * 0.5, 'left')
  ctx.save()
  ctx.clip(slash)
  ctx.fillStyle = knock
  fitText(ctx, size.label, left + panelW * 0.04, 512 * u, panelW * 0.5, 'left')
  ctx.restore()
  ctx.fillStyle = ink
  setFont(ctx, 500, 22 * u, 'normal')
  const info = product.serving ? product.serving.replace('Porção de ', 'Porção ') : ''
  fitText(ctx, info, left + panelW * 0.96, 490 * u, panelW * 0.5, 'right')
  setFont(ctx, 600, 18 * u, 'semi-expanded', 0.5 * u)
  ctx.globalAlpha = 0.75
  fitText(ctx, 'Produto demonstrativo', left + panelW * 0.96, 514 * u, panelW * 0.5, 'right')
  ctx.globalAlpha = 1

  // Painel esquerdo: modo de uso e avisos
  const sideW = W * 0.2
  const lx = W * 0.2 - sideW / 2
  ctx.textAlign = 'left'
  setFont(ctx, 800, 30 * u, 'normal')
  ctx.fillText('Modo de uso', lx, 70 * u)
  setFont(ctx, 450, 21 * u, 'normal')
  let y = wrap(ctx, product.usage, lx, 108 * u, sideW, 28 * u, 5)
  y += 14 * u
  setFont(ctx, 800, 22 * u, 'normal')
  ctx.fillText('Ingredientes', lx, y)
  y += 30 * u
  setFont(ctx, 450, 19 * u, 'normal')
  y = wrap(ctx, product.ingredients, lx, y, sideW, 25 * u, 5)
  y += 10 * u
  setFont(ctx, 650, 19 * u, 'normal')
  wrap(ctx, product.warnings.slice(0, 2).join(' '), lx, Math.min(y, 460 * u), sideW, 25 * u, 3)

  // Painel direito: informação nutricional (valores ilustrativos)
  const rx = W * 0.8 - sideW / 2
  const tableW = sideW
  ctx.strokeStyle = ink
  ctx.lineWidth = 3 * u
  ctx.strokeRect(rx, 40 * u, tableW, 440 * u)
  setFont(ctx, 850, 26 * u, 'normal')
  ctx.fillStyle = ink
  ctx.fillText('Informação nutricional', rx + 16 * u, 78 * u)
  setFont(ctx, 450, 19 * u, 'normal')
  ctx.fillText(product.serving ?? 'Porção', rx + 16 * u, 106 * u)
  ctx.fillRect(rx, 120 * u, tableW, 6 * u)
  const rows = product.nutrition ?? []
  let ry = 158 * u
  rows.slice(0, 7).forEach((r) => {
    setFont(ctx, r.indent ? 450 : 650, 20 * u, 'normal')
    ctx.textAlign = 'left'
    ctx.fillText(r.name, rx + (r.indent ? 34 : 16) * u, ry)
    ctx.textAlign = 'right'
    ctx.fillText(r.perServing, rx + tableW - 90 * u, ry)
    ctx.fillText(r.vd, rx + tableW - 16 * u, ry)
    ctx.fillRect(rx + 12 * u, ry + 12 * u, tableW - 24 * u, 1.5 * u)
    ry += 40 * u
  })
  if (!rows.length) {
    setFont(ctx, 450, 20 * u, 'normal')
    ctx.textAlign = 'left'
    wrap(ctx, 'Tabela completa disponível na página do produto.', rx + 16 * u, ry, tableW - 32, 28 * u)
  }
  ctx.textAlign = 'left'
  setFont(ctx, 600, 17 * u, 'normal')
  ctx.globalAlpha = 0.8
  ctx.fillText('Valores ilustrativos de protótipo.', rx + 16 * u, 462 * u)
  ctx.globalAlpha = 1

  // Verso (emenda): lote e código de barras ilustrativo
  drawBarcode(ctx, W - 150 * u, 300 * u, 120 * u, 150 * u, ink)
  setFont(ctx, 500, 16 * u, 'normal')
  ctx.textAlign = 'left'
  ctx.fillText('Lote DEMO', 30 * u, 470 * u)

  return canvas
}

function drawBarcode(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  let cx = x
  let i = 0
  while (cx < x + w) {
    const bw = [2, 4, 2, 6, 3, 2, 5][i % 7]
    if (i % 2 === 0) ctx.fillRect(cx, y, bw, h)
    cx += bw + 2
    i++
  }
}

function drawShaker(ctx: Ctx, W: number, H: number, pack: Product['pack']) {
  const ink = pack.ink
  // Marca vertical na frente, lida de baixo para cima
  ctx.save()
  ctx.translate(W / 2, H * 0.52)
  ctx.rotate(-Math.PI / 2)
  setFont(ctx, 900, H * 0.2, 'extra-condensed', 6)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ÍMPETO', 0, 0)
  ctx.restore()
  // Barra da marca acima do texto
  ctx.fillStyle = pack.accent
  ctx.fillRect(W / 2 - H * 0.09, H * 0.04, H * 0.18, H * 0.025)
  // Marcação de volume na lateral
  const mx = W * 0.78
  ctx.fillStyle = ink
  for (let ml = 100; ml <= 700; ml += 50) {
    const yy = H - (ml / 700) * H * 0.92
    const major = ml % 100 === 0
    ctx.fillRect(mx, yy, major ? 60 : 30, 4)
    if (major) {
      setFont(ctx, 650, 30, 'normal')
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(`${ml}`, mx + 76, yy)
    }
  }
  setFont(ctx, 650, 26, 'normal')
  ctx.fillText('ml', mx + 76, H * 0.03 + 10)
}

export function drawCapTop(pack: Product['pack']): HTMLCanvasElement {
  const S = 512
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d') as Ctx
  ctx.fillStyle = pack.cap
  ctx.fillRect(0, 0, S, S)
  const ink = hexLum(pack.cap) > 0.5 ? '#1B1D21' : '#EEEFEA'
  // anel interno
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 1
  wordmark(ctx, S / 2, S / 2 + 18, 56, ink, ink)
  return c
}

export function toTexture(canvas: HTMLCanvasElement, maxAniso = 8) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = maxAniso
  t.needsUpdate = true
  return t
}
