import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search, X } from 'lucide-react'
import { categoryBySlug, minPrice, products } from '../data/products'
import { money } from '../lib/format'
import { matches } from '../lib/search'
import { useFocusTrap, useScrollLock } from '../lib/useFocusTrap'
import { ProductImage } from './ProductImage'
import s from './SearchOverlay.module.css'

const SUGGESTIONS = ['whey', 'creatina', 'pré-treino sem cafeína', 'coqueteleira']

export function haystack(p: (typeof products)[number]) {
  return [p.name, categoryBySlug(p.category)?.name, p.summary, p.flavors.map((f) => f.name).join(' ')].join(' ')
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  useFocusTrap(panel, open, onClose, input)
  useScrollLock(open)

  const results = useMemo(() => (q.trim() ? products.filter((p) => matches(haystack(p), q)) : []), [q])

  const go = () => {
    if (!q.trim()) return
    navigate(`/loja?q=${encodeURIComponent(q.trim())}`)
    onClose()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    go()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className={s.backdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} key="bd" />
      )}
      {open && (
        <motion.div
          key="panel"
          ref={panel}
          className={s.panel}
          role="dialog"
          aria-modal="true"
          aria-label="Buscar produtos"
          initial={{ y: '-100%' }}
          animate={{ y: 0 }}
          exit={{ y: '-100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 38 }}
        >
          <div className="wrap">
            <form className={s.form} onSubmit={submit} role="search">
              <label htmlFor="busca" className="sr-only">Buscar produtos</label>
              <Search aria-hidden="true" className={s.icon} />
              <input
                ref={input}
                id="busca"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por produto, categoria ou sabor"
                autoComplete="off"
                enterKeyHint="search"
                aria-describedby="busca-status"
              />
              <button type="button" className={s.close} onClick={onClose} aria-label="Fechar busca">
                <X aria-hidden="true" />
              </button>
            </form>
            <p id="busca-status" className={s.status} aria-live="polite">
              {q.trim() ? `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'} para “${q.trim()}”` : 'Sugestões'}
            </p>
            {!q.trim() && (
              <ul role="list" className={s.suggest}>
                {SUGGESTIONS.map((t) => (
                  <li key={t}>
                    <button type="button" onClick={() => setQ(t)}>{t}</button>
                  </li>
                ))}
              </ul>
            )}
            {q.trim() && results.length === 0 && (
              <p className={s.empty}>
                Nenhum produto encontrado. Tente outro termo, como “whey” ou “cápsulas”, ou{' '}
                <Link to="/loja" className="link" onClick={onClose}>veja a loja inteira</Link>.
              </p>
            )}
            {results.length > 0 && (
              <ul role="list" className={s.results}>
                {results.slice(0, 6).map((p) => (
                  <li key={p.slug}>
                    <Link to={`/produto/${p.slug}`} onClick={onClose} className={s.result}>
                      <span className={s.thumb}><ProductImage product={p} size={120} alt="" /></span>
                      <span>
                        <span className={s.name}>{p.name}</span>
                        <span className={s.meta}>{categoryBySlug(p.category)?.name}</span>
                      </span>
                      <span className="num">{money(minPrice(p))}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {results.length > 0 && (
              <button type="button" className={s.all} onClick={go}>
                Ver todos os resultados na loja
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
