/**
 * Estado compartilhado entre a rolagem (GSAP ScrollTrigger, no DOM) e a cena 3D
 * (useFrame). É um objeto mutável de propósito: nada aqui causa re-render.
 */
export const stage = {
  /** 0 → 1 enquanto o hero sai da tela */
  h: 0,
  /** posição nas linhas: 0 = proteína, 1 = creatina, 2 = pré-treino, >2 saída */
  f: -1,
  /** impulso de giro pedido pelos botões (radianos) */
  nudge: 0,
  /** a cena avisa quando o primeiro quadro com rótulo foi desenhado */
  ready: false,
}

export interface LineScene {
  key: string
  slug: string
  category: string
  title: string
  copy: string
  link: string
  bg: string
  fg: 'light' | 'dark'
  rimA: string
  rimB: string
  dust: string
}

export const LINES: LineScene[] = [
  {
    key: 'proteina',
    slug: 'whey-isolado',
    category: 'whey-protein',
    title: 'Proteína',
    copy: 'Whey concentrado, isolado e blend. A quantidade de proteína por porção está na frente do pote, no mesmo tamanho do sabor.',
    link: 'Ver whey protein',
    bg: '#1f3bd1',
    fg: 'light',
    rimA: '#9db0ff',
    rimB: '#ffffff',
    dust: '#eeefea',
  },
  {
    key: 'creatina',
    slug: 'creatina-monohidratada',
    category: 'creatina',
    title: 'Creatina',
    copy: 'Monohidratada, sem sabor, em pó ou cápsulas. A lista de ingredientes tem uma linha só.',
    link: 'Ver creatina',
    bg: '#e4e6e0',
    fg: 'dark',
    rimA: '#ffffff',
    rimB: '#ffd6a8',
    dust: '#575d66',
  },
  {
    key: 'pre',
    slug: 'pre-treino',
    category: 'pre-treino',
    title: 'Pré-treino',
    copy: 'Com e sem cafeína. Quando tem, a dose em miligramas aparece ao lado do sabor, não no verso.',
    link: 'Ver pré-treino',
    bg: '#1b1d21',
    fg: 'light',
    rimA: '#ff6a3d',
    rimB: '#ffb08a',
    dust: '#d9481f',
  },
]

export const EXIT_BG = '#eeefea'

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Índice da linha visível; a troca acontece no meio da passagem, com o pote de costas. */
export const lineIndex = (f: number) => (f < 0.5 ? 0 : f < 1.5 ? 1 : 2)

/** Cor de fundo da cena para a posição f. */
export function bgAt(f: number) {
  const stops = [...LINES.map((l) => l.bg), EXIT_BG]
  // transições curtas entre linhas (i+0.42..i+0.58), com o pote de costas; saída de 2.1 a 2.35
  for (let i = 0; i < stops.length - 1; i++) {
    const a = i === 2 ? 2.1 : i + 0.42
    const b = i === 2 ? 2.35 : i + 0.58
    if (f < a) return stops[i]
    if (f < b) return mix(stops[i], stops[i + 1], smooth(a, b, f))
  }
  return stops[stops.length - 1]
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (p: number, s: number) => (p >> s) & 255
  const c = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t)
  return `rgb(${c(16)}, ${c(8)}, ${c(0)})`
}
