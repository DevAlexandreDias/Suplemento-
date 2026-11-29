/**
 * CATÁLOGO DEMONSTRATIVO
 * ----------------------
 * "Ímpeto" é uma marca fictícia criada para este protótipo.
 * Todos os produtos, preços, estoques e valores nutricionais abaixo são
 * ILUSTRATIVOS e devem ser substituídos pelos dados reais da loja
 * (rótulo aprovado, tabela nutricional oficial e preço vigente).
 */

export type CategorySlug =
  | 'whey-protein'
  | 'creatina'
  | 'pre-treino'
  | 'hipercaloricos'
  | 'vitaminas'
  | 'acessorios'

export type PackShape = 'tub' | 'bottle' | 'shaker'
export type Format = 'po' | 'capsulas' | 'acessorio'

export interface Category {
  slug: CategorySlug
  name: string
  short: string
  /** Frase curta usada no menu e na página da categoria. */
  blurb: string
}

export interface Flavor {
  id: string
  name: string
  /** Cor da faixa de sabor no rótulo. */
  swatch: string
}

export interface Size {
  id: string
  label: string
  /** Preço demonstrativo em centavos. */
  price: number
  /** Escala da embalagem 3D (1 = pote padrão). */
  scale: number
  servings?: number
}

export interface NutritionRow {
  name: string
  per100: string
  perServing: string
  vd: string
  indent?: boolean
}

export interface Product {
  slug: string
  name: string
  /** Nome quebrado em linhas para o rótulo 3D. */
  labelLines: string[]
  category: CategorySlug
  format: Format
  shape: PackShape
  /** Cores da embalagem */
  pack: { body: string; label: string; ink: string; cap: string; accent: string }
  flavors: Flavor[]
  sizes: Size[]
  /** Sabores esgotados (id do sabor) — demonstra o estado de indisponível. */
  soldOut?: string[]
  summary: string
  description: string
  usage: string
  ingredients: string
  serving?: string
  nutrition?: NutritionRow[]
  warnings: string[]
  /** Ordem de relevância padrão no catálogo */
  rank: number
  related: string[]
}

export const categories: Category[] = [
  { slug: 'whey-protein', name: 'Whey Protein', short: 'Whey', blurb: 'Proteína do soro do leite em três versões.' },
  { slug: 'creatina', name: 'Creatina', short: 'Creatina', blurb: 'Monohidratada, sem sabor, em pó ou cápsulas.' },
  { slug: 'pre-treino', name: 'Pré-treino', short: 'Pré-treino', blurb: 'Com e sem cafeína, dose em destaque.' },
  { slug: 'hipercaloricos', name: 'Hipercalóricos', short: 'Hipercalórico', blurb: 'Carboidratos e proteína em uma porção.' },
  { slug: 'vitaminas', name: 'Vitaminas', short: 'Vitaminas', blurb: 'Cápsulas para completar a rotina.' },
  { slug: 'acessorios', name: 'Acessórios', short: 'Acessórios', blurb: 'O que vai na mochila junto.' },
]

/* Paleta das embalagens (ver tokens.css) */
const C = {
  cobalto: '#1F3BD1',
  cobaltoEsc: '#142A9E',
  giz: '#EEEFEA',
  ferro: '#1B1D21',
  grafite: '#2B2E34',
  brasa: '#D9481F',
  ambar: '#E39B2D',
  musgo: '#2F6E4F',
  aco: '#8E959D',
}

const F = {
  baunilha: { id: 'baunilha', name: 'Baunilha', swatch: '#E9D9A6' },
  chocolate: { id: 'chocolate', name: 'Chocolate', swatch: '#5A3A28' },
  morango: { id: 'morango', name: 'Morango', swatch: '#D9566B' },
  natural: { id: 'natural', name: 'Natural', swatch: '#D8D6CC' },
  cookies: { id: 'cookies', name: 'Cookies', swatch: '#8C6A4C' },
  doceDeLeite: { id: 'doce-de-leite', name: 'Doce de leite', swatch: '#B9824A' },
  banana: { id: 'banana', name: 'Banana', swatch: '#E8C94A' },
  limao: { id: 'limao', name: 'Limão', swatch: '#B7D046' },
  frutasVermelhas: { id: 'frutas-vermelhas', name: 'Frutas vermelhas', swatch: '#A82746' },
  uva: { id: 'uva', name: 'Uva', swatch: '#5B2D6B' },
  semSabor: { id: 'sem-sabor', name: 'Sem sabor', swatch: '#C9CBC4' },
} satisfies Record<string, Flavor>

const SUPPLEMENT_WARNINGS = [
  'Este produto não é um medicamento.',
  'Não exceder a recomendação diária de consumo indicada na embalagem.',
  'Mantenha fora do alcance de crianças.',
]

/** Monta uma tabela nutricional ilustrativa a partir dos valores por porção. */
function table(servingGrams: number, rows: [string, number, string, number | null, boolean?][]): NutritionRow[] {
  const f = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return rows.map(([name, perServing, unit, vd, indent]) => ({
    name,
    perServing: `${f(perServing)} ${unit}`,
    per100: `${f((perServing / servingGrams) * 100)} ${unit}`,
    vd: vd === null ? '—' : `${vd}%`,
    indent,
  }))
}

export const products: Product[] = [
  {
    slug: 'whey-isolado',
    name: 'Whey Isolado',
    labelLines: ['WHEY', 'ISOLADO'],
    category: 'whey-protein',
    format: 'po',
    shape: 'tub',
    pack: { body: C.giz, label: C.giz, ink: C.ferro, cap: C.cobalto, accent: C.cobalto },
    flavors: [F.baunilha, F.chocolate, F.cookies],
    sizes: [{ id: '900g', label: '900 g', price: 21990, scale: 1, servings: 30 }],
    summary: 'Proteína isolada do soro do leite. Porção de 30 g.',
    description:
      'Proteína do soro do leite isolada, com menos gordura e lactose que a versão concentrada. Pote de 900 g com 30 porções de 30 g. A quantidade de proteína por porção está impressa na frente do rótulo.',
    usage: 'Misture 1 dosador (30 g) em 200 ml de água ou leite. Consuma conforme orientação de nutricionista.',
    ingredients:
      'Proteína isolada do soro do leite, aromatizante, espessante goma xantana, edulcorante sucralose. Contém leite e derivados. Pode conter soja.',
    serving: 'Porção de 30 g (1 dosador)',
    nutrition: table(30, [
      ['Valor energético', 112, 'kcal', 6],
      ['Carboidratos', 1.2, 'g', 0],
      ['Açúcares totais', 0.6, 'g', null, true],
      ['Proteínas', 26, 'g', 52],
      ['Gorduras totais', 0.4, 'g', 1],
      ['Gorduras saturadas', 0.2, 'g', 1, true],
      ['Sódio', 55, 'mg', 3],
    ]),
    warnings: [...SUPPLEMENT_WARNINGS, 'Contém lactose.', 'Alérgicos: contém derivados de leite.'],
    rank: 1,
    related: ['creatina-monohidratada', 'coqueteleira', 'whey-concentrado'],
  },
  {
    slug: 'whey-concentrado',
    name: 'Whey Concentrado',
    labelLines: ['WHEY', 'CONCEN—', 'TRADO'],
    category: 'whey-protein',
    format: 'po',
    shape: 'tub',
    pack: { body: C.cobalto, label: C.cobalto, ink: C.giz, cap: C.giz, accent: C.cobaltoEsc },
    flavors: [F.baunilha, F.chocolate, F.morango, F.natural],
    sizes: [
      { id: '900g', label: '900 g', price: 13990, scale: 1, servings: 30 },
      { id: '1800g', label: '1,8 kg', price: 25990, scale: 1.18, servings: 60 },
    ],
    summary: 'Proteína concentrada do soro do leite. Porção de 30 g.',
    description:
      'Proteína concentrada do soro do leite, a versão mais comum do whey. Disponível em pote de 900 g (30 porções) ou 1,8 kg (60 porções).',
    usage: 'Misture 1 dosador (30 g) em 200 ml de água ou leite. Consuma conforme orientação de nutricionista.',
    ingredients:
      'Proteína concentrada do soro do leite, cacau em pó (sabor chocolate), aromatizante, espessante goma xantana, edulcorante sucralose. Contém leite e derivados. Contém glúten.',
    serving: 'Porção de 30 g (1 dosador)',
    nutrition: table(30, [
      ['Valor energético', 118, 'kcal', 6],
      ['Carboidratos', 3.1, 'g', 1],
      ['Açúcares totais', 2.2, 'g', null, true],
      ['Proteínas', 22, 'g', 44],
      ['Gorduras totais', 1.9, 'g', 3],
      ['Gorduras saturadas', 1.1, 'g', 6, true],
      ['Sódio', 64, 'mg', 3],
    ]),
    warnings: [...SUPPLEMENT_WARNINGS, 'Contém lactose.', 'Contém glúten.'],
    rank: 2,
    related: ['coqueteleira', 'creatina-monohidratada', 'hipercalorico'],
  },
  {
    slug: 'whey-blend',
    name: 'Whey Blend',
    labelLines: ['WHEY', 'BLEND'],
    category: 'whey-protein',
    format: 'po',
    shape: 'tub',
    pack: { body: C.ferro, label: C.ferro, ink: C.giz, cap: C.cobalto, accent: C.cobalto },
    flavors: [F.chocolate, F.doceDeLeite],
    soldOut: ['doce-de-leite'],
    sizes: [{ id: '900g', label: '900 g', price: 11990, scale: 1, servings: 30 }],
    summary: 'Mistura de whey concentrado e isolado. Porção de 30 g.',
    description:
      'Mistura de proteína concentrada e isolada do soro do leite. Pote de 900 g com 30 porções de 30 g.',
    usage: 'Misture 1 dosador (30 g) em 200 ml de água ou leite. Consuma conforme orientação de nutricionista.',
    ingredients:
      'Proteína concentrada do soro do leite, proteína isolada do soro do leite, cacau em pó, aromatizante, espessante goma xantana, edulcorante sucralose. Contém leite e derivados.',
    serving: 'Porção de 30 g (1 dosador)',
    nutrition: table(30, [
      ['Valor energético', 116, 'kcal', 6],
      ['Carboidratos', 2.6, 'g', 1],
      ['Açúcares totais', 1.8, 'g', null, true],
      ['Proteínas', 23, 'g', 46],
      ['Gorduras totais', 1.5, 'g', 2],
      ['Gorduras saturadas', 0.9, 'g', 5, true],
      ['Sódio', 60, 'mg', 3],
    ]),
    warnings: [...SUPPLEMENT_WARNINGS, 'Contém lactose.'],
    rank: 5,
    related: ['whey-isolado', 'coqueteleira', 'creatina-monohidratada'],
  },
  {
    slug: 'creatina-monohidratada',
    name: 'Creatina Monohidratada',
    labelLines: ['CREA—', 'TINA'],
    category: 'creatina',
    format: 'po',
    shape: 'tub',
    pack: { body: C.ferro, label: C.ferro, ink: C.giz, cap: C.ferro, accent: C.aco },
    flavors: [F.semSabor],
    sizes: [
      { id: '300g', label: '300 g', price: 9990, scale: 0.82, servings: 100 },
      { id: '150g', label: '150 g', price: 5990, scale: 0.7, servings: 50 },
    ],
    summary: 'Creatina monohidratada, sem sabor. Porção de 3 g.',
    description:
      'Um ingrediente só: creatina monohidratada. Sem sabor, dissolve em água, suco ou junto do whey. Pote de 300 g (100 porções) ou 150 g (50 porções).',
    usage: 'Misture 1 dosador (3 g) em 200 ml de água ou suco, uma vez ao dia. Consuma conforme orientação de nutricionista.',
    ingredients: 'Creatina monohidratada. Não contém glúten.',
    serving: 'Porção de 3 g (1 dosador)',
    nutrition: table(3, [
      ['Valor energético', 0, 'kcal', 0],
      ['Carboidratos', 0, 'g', 0],
      ['Proteínas', 0, 'g', 0],
      ['Gorduras totais', 0, 'g', 0],
      ['Sódio', 0, 'mg', 0],
      ['Creatina', 3, 'g', null],
    ]),
    warnings: [...SUPPLEMENT_WARNINGS, 'Não contém glúten.'],
    rank: 3,
    related: ['whey-isolado', 'creatina-capsulas', 'coqueteleira'],
  },
  {
    slug: 'creatina-capsulas',
    name: 'Creatina em Cápsulas',
    labelLines: ['CREA—', 'TINA'],
    category: 'creatina',
    format: 'capsulas',
    shape: 'bottle',
    pack: { body: C.ferro, label: C.ferro, ink: C.giz, cap: C.giz, accent: C.aco },
    flavors: [F.semSabor],
    sizes: [{ id: '120caps', label: '120 cápsulas', price: 7990, scale: 1, servings: 40 }],
    summary: 'Creatina monohidratada em cápsulas. Porção de 3 cápsulas.',
    description:
      'A mesma creatina monohidratada, em cápsulas para levar no bolso. Frasco com 120 cápsulas, 40 porções de 3 cápsulas.',
    usage: 'Ingira 3 cápsulas ao dia com água. Consuma conforme orientação de nutricionista.',
    ingredients: 'Creatina monohidratada, cápsula de gelatina, antiumectante estearato de magnésio.',
    serving: 'Porção de 3 cápsulas (3 g)',
    nutrition: table(3, [
      ['Valor energético', 4, 'kcal', 0],
      ['Carboidratos', 0, 'g', 0],
      ['Proteínas', 1, 'g', 2],
      ['Gorduras totais', 0, 'g', 0],
      ['Sódio', 0, 'mg', 0],
      ['Creatina', 2.4, 'g', null],
    ]),
    warnings: SUPPLEMENT_WARNINGS,
    rank: 8,
    related: ['creatina-monohidratada', 'multivitaminico', 'whey-isolado'],
  },
  {
    slug: 'pre-treino',
    name: 'Pré-treino',
    labelLines: ['PRÉ—', 'TREINO'],
    category: 'pre-treino',
    format: 'po',
    shape: 'tub',
    pack: { body: C.brasa, label: C.brasa, ink: C.giz, cap: C.ferro, accent: C.ferro },
    flavors: [F.limao, F.frutasVermelhas, F.uva],
    sizes: [{ id: '300g', label: '300 g', price: 12990, scale: 0.86, servings: 30 }],
    summary: 'Pré-treino com cafeína. Porção de 10 g.',
    description:
      'Pré-treino em pó com cafeína. A quantidade de cafeína por porção aparece na frente do pote, ao lado do sabor. Pote de 300 g com 30 porções de 10 g.',
    usage: 'Misture 1 dosador (10 g) em 250 ml de água, 30 minutos antes do treino. Não consuma mais de 1 porção ao dia.',
    ingredients:
      'Beta-alanina, citrulina, cafeína anidra, acidulante ácido cítrico, aromatizante, edulcorante sucralose, corante.',
    serving: 'Porção de 10 g (1 dosador)',
    nutrition: table(10, [
      ['Valor energético', 12, 'kcal', 1],
      ['Carboidratos', 2.8, 'g', 1],
      ['Proteínas', 0, 'g', 0],
      ['Gorduras totais', 0, 'g', 0],
      ['Sódio', 18, 'mg', 1],
      ['Cafeína', 200, 'mg', null],
    ]),
    warnings: [
      ...SUPPLEMENT_WARNINGS,
      'Contém cafeína. Não recomendado para crianças, gestantes, lactantes e pessoas sensíveis à cafeína.',
    ],
    rank: 4,
    related: ['pre-treino-sem-cafeina', 'coqueteleira', 'creatina-monohidratada'],
  },
  {
    slug: 'pre-treino-sem-cafeina',
    name: 'Pré-treino Sem Cafeína',
    labelLines: ['PRÉ—', 'TREINO'],
    category: 'pre-treino',
    format: 'po',
    shape: 'tub',
    pack: { body: C.giz, label: C.giz, ink: C.ferro, cap: C.brasa, accent: C.brasa },
    flavors: [F.limao],
    sizes: [{ id: '300g', label: '300 g', price: 11990, scale: 0.86, servings: 30 }],
    summary: 'Pré-treino sem estimulantes. Porção de 10 g.',
    description:
      'Versão sem cafeína e sem outros estimulantes, para quem treina à noite. Pote de 300 g com 30 porções de 10 g.',
    usage: 'Misture 1 dosador (10 g) em 250 ml de água, 30 minutos antes do treino.',
    ingredients: 'Beta-alanina, citrulina, acidulante ácido cítrico, aromatizante, edulcorante sucralose.',
    serving: 'Porção de 10 g (1 dosador)',
    nutrition: table(10, [
      ['Valor energético', 10, 'kcal', 1],
      ['Carboidratos', 2.4, 'g', 1],
      ['Proteínas', 0, 'g', 0],
      ['Gorduras totais', 0, 'g', 0],
      ['Sódio', 16, 'mg', 1],
    ]),
    warnings: SUPPLEMENT_WARNINGS,
    rank: 9,
    related: ['pre-treino', 'creatina-monohidratada', 'coqueteleira'],
  },
  {
    slug: 'hipercalorico',
    name: 'Hipercalórico',
    labelLines: ['HIPER—', 'CALÓRICO'],
    category: 'hipercaloricos',
    format: 'po',
    shape: 'tub',
    pack: { body: C.ambar, label: C.ambar, ink: C.ferro, cap: C.ferro, accent: C.ferro },
    flavors: [F.chocolate, F.baunilha, F.banana],
    sizes: [
      { id: '3kg', label: '3 kg', price: 14990, scale: 1.26, servings: 30 },
      { id: '1500g', label: '1,5 kg', price: 8990, scale: 1.08, servings: 15 },
    ],
    summary: 'Carboidratos e proteína para ganho de peso. Porção de 100 g.',
    description:
      'Mistura de carboidratos e proteína do soro do leite. Pote de 3 kg (30 porções) ou 1,5 kg (15 porções) de 100 g.',
    usage: 'Misture 2 dosadores (100 g) em 300 ml de leite. Consuma conforme orientação de nutricionista.',
    ingredients:
      'Maltodextrina, proteína concentrada do soro do leite, cacau em pó, aromatizante, espessante goma xantana, edulcorante sucralose. Contém leite e derivados.',
    serving: 'Porção de 100 g (2 dosadores)',
    nutrition: table(100, [
      ['Valor energético', 380, 'kcal', 19],
      ['Carboidratos', 74, 'g', 25],
      ['Açúcares totais', 8, 'g', null, true],
      ['Proteínas', 16, 'g', 32],
      ['Gorduras totais', 2, 'g', 3],
      ['Gorduras saturadas', 1.2, 'g', 6, true],
      ['Sódio', 120, 'mg', 6],
    ]),
    warnings: [...SUPPLEMENT_WARNINGS, 'Contém lactose.'],
    rank: 6,
    related: ['whey-concentrado', 'coqueteleira', 'creatina-monohidratada'],
  },
  {
    slug: 'multivitaminico',
    name: 'Multivitamínico',
    labelLines: ['MULTI—', 'VITAMÍNICO'],
    category: 'vitaminas',
    format: 'capsulas',
    shape: 'bottle',
    pack: { body: C.musgo, label: C.musgo, ink: C.giz, cap: C.giz, accent: C.ferro },
    flavors: [F.semSabor],
    sizes: [{ id: '60caps', label: '60 cápsulas', price: 4990, scale: 1, servings: 60 }],
    summary: 'Vitaminas e minerais em cápsulas. 1 cápsula ao dia.',
    description: 'Vitaminas e minerais em cápsulas, uma por dia. Frasco com 60 cápsulas.',
    usage: 'Ingira 1 cápsula ao dia com água, junto de uma refeição.',
    ingredients:
      'Vitaminas A, C, D, E, K e do complexo B, zinco, selênio, magnésio, cápsula de gelatina, antiumectante estearato de magnésio.',
    serving: 'Porção de 1 cápsula',
    warnings: SUPPLEMENT_WARNINGS,
    rank: 7,
    related: ['vitamina-d3', 'omega-3', 'creatina-capsulas'],
  },
  {
    slug: 'vitamina-d3',
    name: 'Vitamina D3',
    labelLines: ['VITAMINA', 'D3'],
    category: 'vitaminas',
    format: 'capsulas',
    shape: 'bottle',
    pack: { body: C.giz, label: C.giz, ink: C.ferro, cap: C.musgo, accent: C.musgo },
    flavors: [F.semSabor],
    sizes: [{ id: '60caps', label: '60 cápsulas', price: 3490, scale: 0.9, servings: 60 }],
    summary: 'Vitamina D3 em cápsulas. 1 cápsula ao dia.',
    description: 'Vitamina D3 (colecalciferol) em cápsulas, uma por dia. Frasco com 60 cápsulas.',
    usage: 'Ingira 1 cápsula ao dia com água, junto de uma refeição.',
    ingredients: 'Óleo de girassol, colecalciferol, cápsula de gelatina.',
    serving: 'Porção de 1 cápsula',
    warnings: SUPPLEMENT_WARNINGS,
    rank: 10,
    related: ['multivitaminico', 'omega-3', 'whey-isolado'],
  },
  {
    slug: 'omega-3',
    name: 'Ômega 3',
    labelLines: ['ÔMEGA', '3'],
    category: 'vitaminas',
    format: 'capsulas',
    shape: 'bottle',
    pack: { body: C.ferro, label: C.ferro, ink: C.giz, cap: C.musgo, accent: C.musgo },
    flavors: [F.semSabor],
    sizes: [{ id: '120caps', label: '120 cápsulas', price: 6990, scale: 1.06, servings: 60 }],
    summary: 'Óleo de peixe em cápsulas. 2 cápsulas ao dia.',
    description: 'Óleo de peixe em cápsulas. Frasco com 120 cápsulas, 60 porções de 2 cápsulas.',
    usage: 'Ingira 2 cápsulas ao dia com água, junto de uma refeição.',
    ingredients: 'Óleo de peixe, cápsula de gelatina, antioxidante tocoferol.',
    serving: 'Porção de 2 cápsulas',
    warnings: [...SUPPLEMENT_WARNINGS, 'Alérgicos: contém peixe.'],
    rank: 11,
    related: ['multivitaminico', 'vitamina-d3', 'whey-isolado'],
  },
  {
    slug: 'coqueteleira',
    name: 'Coqueteleira 700 ml',
    labelLines: ['ÍMPETO'],
    category: 'acessorios',
    format: 'acessorio',
    shape: 'shaker',
    pack: { body: C.ferro, label: C.ferro, ink: C.giz, cap: C.ferro, accent: C.cobalto },
    flavors: [
      { id: 'ferro', name: 'Grafite', swatch: C.ferro },
      { id: 'cobalto', name: 'Cobalto', swatch: C.cobalto },
      { id: 'giz', name: 'Giz', swatch: C.giz },
    ],
    sizes: [{ id: '700ml', label: '700 ml', price: 3990, scale: 1 }],
    summary: 'Coqueteleira de 700 ml com tampa de rosca e bico.',
    description:
      'Coqueteleira de 700 ml com marcação de volume, tampa de rosca e bico com trava. Livre de BPA.',
    usage: 'Lave antes do primeiro uso. Não use no micro-ondas. Lave à mão para preservar a impressão.',
    ingredients: 'Copo em polipropileno, tampa em polipropileno, vedação em silicone.',
    warnings: ['Não indicado para líquidos quentes.', 'Não use no micro-ondas.'],
    rank: 12,
    related: ['whey-isolado', 'creatina-monohidratada', 'pre-treino'],
  },
]

/** Cor da coqueteleira por variação */
export function packFor(product: Product, flavorId?: string) {
  if (product.shape === 'shaker' && flavorId) {
    const map: Record<string, Product['pack']> = {
      ferro: { body: C.ferro, label: C.ferro, ink: C.giz, cap: C.ferro, accent: C.cobalto },
      cobalto: { body: C.cobalto, label: C.cobalto, ink: C.giz, cap: C.cobaltoEsc, accent: C.ferro },
      giz: { body: C.giz, label: C.giz, ink: C.ferro, cap: C.giz, accent: C.cobalto },
    }
    return map[flavorId] ?? product.pack
  }
  return product.pack
}

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug)
export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug)
export const productsIn = (slug: CategorySlug) => products.filter((p) => p.category === slug)
export const minPrice = (p: Product) => Math.min(...p.sizes.map((s) => s.price))
export const isAvailable = (p: Product) => p.flavors.some((f) => !p.soldOut?.includes(f.id))

export const formatLabels: Record<Format, string> = {
  po: 'Pó',
  capsulas: 'Cápsulas',
  acessorio: 'Acessório',
}

export const PALETTE = C
