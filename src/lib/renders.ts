import type { AngleName } from '../three/Packaging'

/**
 * Imagens WebP geradas a partir do modelo 3D (scripts/render-products.mjs).
 * - <slug>__<angulo>.webp      — sabor padrão, 4 ângulos
 * - <slug>__f-<sabor>.webp     — vista frontal de cada sabor/cor
 */
export function renderSrc(slug: string, opts: { angle?: AngleName; flavor?: string } = {}) {
  const base = `${import.meta.env.BASE_URL}renders/`
  if (opts.flavor) return `${base}${slug}__f-${opts.flavor}.webp`
  return `${base}${slug}__${opts.angle ?? 'frente'}.webp`
}
