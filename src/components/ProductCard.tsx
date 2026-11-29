import { useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Check, Plus } from 'lucide-react'
import { categoryBySlug, minPrice, type Product } from '../data/products'
import { money } from '../lib/format'
import { useCart } from '../store/cart'
import { useUI } from '../store/ui'
import { ProductImage } from './ProductImage'
import s from './ProductCard.module.css'

/** Fundo do "pedestal" de cada produto, derivado da cor da embalagem. */
export const TINT: Record<string, string> = {
  '#EEEFEA': '#dfe2db',
  '#1F3BD1': '#d5dde8',
  '#1B1D21': '#d3d6cf',
  '#D9481F': '#f2d8cd',
  '#E39B2D': '#f3e2c4',
  '#2F6E4F': '#d4e3d9',
}
export const tintOf = (p: Product) => TINT[p.pack.body] ?? '#e4e6e0'

export function useQuickAdd(p: Product) {
  const add = useCart((st) => st.add)
  const setOpen = useCart((st) => st.setOpen)
  const showToast = useUI((st) => st.showToast)
  const [added, setAdded] = useState(false)
  const flavor = p.flavors.find((f) => !p.soldOut?.includes(f.id))
  const size = p.sizes[0]
  const variant = [flavor && flavor.id !== 'sem-sabor' ? flavor.name.toLowerCase() : null, size.label].filter(Boolean).join(', ')
  const run = () => {
    if (!flavor) return
    add(p.slug, flavor.id, size.id)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1600)
    showToast(`${p.name} (${variant}) adicionado ao carrinho.`, { label: 'Ver carrinho', run: () => setOpen(true) })
  }
  return { run, added, variant, available: !!flavor }
}

type Variant = 'grid' | 'feature' | 'row'

export function ProductCard({ product: p, variant = 'grid', eager }: { product: Product; variant?: Variant; eager?: boolean }) {
  const media = useRef<HTMLAnchorElement>(null)
  const reduced = useUI((st) => st.reducedMotion)
  const { run, added, variant: v, available } = useQuickAdd(p)
  const multi = p.flavors.length > 1 || p.sizes.length > 1
  const flavors = p.flavors.filter((f) => f.id !== 'sem-sabor')

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !media.current) return
    const r = media.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    media.current.style.setProperty('--rx', `${-y * 10}deg`)
    media.current.style.setProperty('--ry', `${x * 14}deg`)
    media.current.style.setProperty('--sx', `${-x * 14}px`)
  }
  const onLeave = () => {
    media.current?.style.setProperty('--rx', '0deg')
    media.current?.style.setProperty('--ry', '0deg')
    media.current?.style.setProperty('--sx', '0px')
  }

  const meta = [
    p.sizes.map((sz) => sz.label).join(' ou '),
    flavors.length > 1 ? `${flavors.length} ${p.category === 'acessorios' ? 'cores' : 'sabores'}` : flavors[0]?.name,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <article className={`${s.card} ${s[variant]}`} style={{ '--tint': tintOf(p) } as React.CSSProperties}>
      <Link ref={media} to={`/produto/${p.slug}`} className={s.media} onPointerMove={onMove} onPointerLeave={onLeave} tabIndex={-1} aria-hidden="true">
        <span className={s.plinth} />
        <span className={s.img}>
          <ProductImage product={p} angle="frente" size={900} eager={eager} alt="" />
        </span>
        {!available && <span className={s.flag}>Esgotado</span>}
      </Link>
      <div className={s.body}>
        <p className={s.cat}>{categoryBySlug(p.category)?.name}</p>
        <h3 className={s.name}>
          <Link to={`/produto/${p.slug}`}>{p.name}</Link>
        </h3>
        <p className={s.meta}>{meta}</p>
        {variant === 'feature' && <p className={s.summary}>{p.summary}</p>}
        <div className={s.foot}>
          <p className={`${s.price} num`}>
            {p.sizes.length > 1 && <span className={s.from}>a partir de </span>}
            {money(minPrice(p))}
          </p>
          <motion.button
            type="button"
            className={s.add}
            onClick={run}
            disabled={!available}
            data-added={added || undefined}
            whileTap={{ scale: 0.92 }}
            aria-label={available ? `Adicionar ${p.name}${multi ? ` (${v})` : ''} ao carrinho` : `${p.name} esgotado`}
          >
            {added ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
            <span>{added ? 'Adicionado' : 'Adicionar'}</span>
          </motion.button>
        </div>
      </div>
    </article>
  )
}
