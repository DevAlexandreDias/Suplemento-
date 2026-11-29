import { useState } from 'react'
import type { Product } from '../data/products'
import { renderSrc } from '../lib/renders'
import type { AngleName } from '../three/Packaging'

interface Props {
  product: Product
  flavorId?: string
  angle?: AngleName
  size?: number
  className?: string
  eager?: boolean
  alt?: string
}

/** Imagem de produto renderizada do modelo 3D. Reserva o espaço para não pular o layout. */
export function ProductImage({ product, flavorId, angle, size = 900, className, eager, alt }: Props) {
  const [failed, setFailed] = useState(false)
  const flavor = product.flavors.find((f) => f.id === flavorId)
  const src = flavorId && !angle ? renderSrc(product.slug, { flavor: flavorId }) : renderSrc(product.slug, { angle })
  const text =
    alt ?? `${product.name}${flavor && flavor.id !== 'sem-sabor' ? `, ${flavor.name.toLowerCase()}` : ''} — embalagem demonstrativa`
  if (failed) {
    return <div className={className} role="img" aria-label={text} style={{ aspectRatio: '1', background: product.pack.body, opacity: 0.25 }} />
  }
  return (
    <img
      className={className}
      src={src}
      alt={text}
      width={size}
      height={size}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  )
}
