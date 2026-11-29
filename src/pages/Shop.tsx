import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Button } from '../components/Button'
import { ProductCard } from '../components/ProductCard'
import { haystack } from '../components/SearchOverlay'
import { categories, categoryBySlug, formatLabels, isAvailable, minPrice, products, type CategorySlug, type Format } from '../data/products'
import { matches } from '../lib/search'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { useFocusTrap, useScrollLock } from '../lib/useFocusTrap'
import { useUI } from '../store/ui'
import s from './Shop.module.css'

const PRICES = [
  { id: 'ate-60', label: 'Até R$ 60', test: (c: number) => c <= 6000 },
  { id: '60-120', label: 'R$ 60 a R$ 120', test: (c: number) => c > 6000 && c <= 12000 },
  { id: 'acima-120', label: 'Acima de R$ 120', test: (c: number) => c > 12000 },
]
const SORTS = [
  { id: 'relevancia', label: 'Relevância' },
  { id: 'menor-preco', label: 'Menor preço' },
  { id: 'maior-preco', label: 'Maior preço' },
  { id: 'nome', label: 'Nome, de A a Z' },
]

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : [])

export default function Shop() {
  const { categoria } = useParams()
  const category = categoria ? categoryBySlug(categoria) : undefined
  const [params, setParams] = useSearchParams()
  const [sheet, setSheet] = useState(false)
  const reduced = useUI((st) => st.reducedMotion)
  useDocumentTitle(category ? category.name : 'Loja')

  const q = params.get('q') ?? ''
  const formats = list(params.get('formato')) as Format[]
  const flavors = list(params.get('sabor'))
  const price = params.get('preco') ?? ''
  const onlyAvailable = params.get('disponivel') === '1'
  const sort = params.get('ordem') ?? 'relevancia'

  const update = useCallback(
    (patch: Record<string, string | null>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v === null || v === '') next.delete(k)
            else next.set(k, v)
          }
          return next
        },
        { replace: true, preventScrollReset: true },
      )
    },
    [setParams],
  )
  const toggleIn = (key: string, current: string[], value: string) =>
    update({ [key]: (current.includes(value) ? current.filter((x) => x !== value) : [...current, value]).join(',') })

  // base: categoria + busca; filtros aplicados em cima
  const base = useMemo(
    () => products.filter((p) => (!category || p.category === category.slug) && (!q.trim() || matches(haystack(p), q))),
    [category, q],
  )
  const flavorOptions = useMemo(() => {
    const map = new Map<string, string>()
    base.forEach((p) => p.category !== 'acessorios' && p.flavors.forEach((f) => f.id !== 'sem-sabor' && map.set(f.id, f.name)))
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
  }, [base])
  const formatOptions = useMemo(() => [...new Set(base.map((p) => p.format))], [base])

  const results = useMemo(() => {
    const priceRule = PRICES.find((p) => p.id === price)
    const r = base.filter(
      (p) =>
        (!formats.length || formats.includes(p.format)) &&
        (!flavors.length || p.flavors.some((f) => flavors.includes(f.id))) &&
        (!priceRule || p.sizes.some((sz) => priceRule.test(sz.price))) &&
        (!onlyAvailable || isAvailable(p)),
    )
    const sorted = [...r]
    if (sort === 'menor-preco') sorted.sort((a, b) => minPrice(a) - minPrice(b))
    else if (sort === 'maior-preco') sorted.sort((a, b) => minPrice(b) - minPrice(a))
    else if (sort === 'nome') sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    else sorted.sort((a, b) => a.rank - b.rank)
    return sorted
  }, [base, formats, flavors, price, onlyAvailable, sort])

  const chips = [
    ...formats.map((f) => ({ label: formatLabels[f], clear: () => toggleIn('formato', formats, f) })),
    ...flavors.map((f) => ({ label: flavorOptions.find(([id]) => id === f)?.[1] ?? f, clear: () => toggleIn('sabor', flavors, f) })),
    ...(price ? [{ label: PRICES.find((p) => p.id === price)?.label ?? price, clear: () => update({ preco: null }) }] : []),
    ...(onlyAvailable ? [{ label: 'Só disponíveis', clear: () => update({ disponivel: null }) }] : []),
  ]
  const clearAll = () => update({ formato: null, sabor: null, preco: null, disponivel: null })
  const filterCount = chips.length

  const filters = (
    <Filters
      formatOptions={formatOptions}
      formats={formats}
      onFormat={(f) => toggleIn('formato', formats, f)}
      flavorOptions={flavorOptions}
      flavors={flavors}
      onFlavor={(f) => toggleIn('sabor', flavors, f)}
      price={price}
      onPrice={(p) => update({ preco: p === price ? null : p })}
      onlyAvailable={onlyAvailable}
      onAvailable={(v) => update({ disponivel: v ? '1' : null })}
    />
  )

  const title = category ? category.name : q ? 'Busca' : 'Loja'

  return (
    <div className={s.page}>
      <header className={`wrap ${s.head}`}>
        <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'Loja', to: '/loja' }, ...(category ? [{ label: category.name }] : [])]} />
        <div className={s.titleRow}>
          <h1 className={`display ${s.title}`}>{title}</h1>
          <p className={s.blurb}>{category ? category.blurb : 'Todos os produtos da Ímpeto, com busca, filtros e ordenação.'}</p>
        </div>
        <nav aria-label="Categorias" className={s.tabs}>
          <ul role="list">
            <li>
              <Link to={{ pathname: '/loja', search: q ? `?q=${encodeURIComponent(q)}` : '' }} aria-current={!category ? 'page' : undefined}>
                Todos <span className="num">{products.length}</span>
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link to={`/loja/${c.slug}`} aria-current={category?.slug === c.slug ? 'page' : undefined}>
                  {c.name} <span className="num">{products.filter((p) => p.category === c.slug).length}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className={`wrap ${s.layout}`}>
        <aside className={s.sidebar} aria-label="Filtros">
          {filters}
        </aside>

        <section className={s.main} aria-labelledby="resultado">
          <div className={s.toolbar}>
            <SearchField value={q} onChange={(v) => update({ q: v || null })} />
            <button type="button" className={s.filterBtn} onClick={() => setSheet(true)} aria-haspopup="dialog">
              <SlidersHorizontal aria-hidden="true" /> Filtros {filterCount > 0 && <span className={`${s.count} num`}>{filterCount}</span>}
            </button>
            <label className={s.sort}>
              <span>Ordenar por</span>
              <select value={sort} onChange={(e) => update({ ordem: e.target.value === 'relevancia' ? null : e.target.value })}>
                {SORTS.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className={s.status}>
            <p id="resultado" aria-live="polite" className="num">
              {results.length} {results.length === 1 ? 'produto' : 'produtos'}
              {q.trim() && <> para “{q.trim()}”</>}
            </p>
            {chips.length > 0 && (
              <ul role="list" className={s.chips} aria-label="Filtros ativos">
                <AnimatePresence initial={false}>
                  {chips.map((c) => (
                    <motion.li key={c.label} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                      <button type="button" onClick={c.clear} aria-label={`Remover filtro ${c.label}`}>
                        {c.label} <X aria-hidden="true" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
                <li>
                  <button type="button" className={s.clear} onClick={clearAll}>Limpar filtros</button>
                </li>
              </ul>
            )}
          </div>

          {results.length === 0 ? (
            <div className={s.empty}>
              <p className="headline">Nenhum produto com essa combinação.</p>
              <p className="muted">
                {q.trim() ? `Confira a grafia de “${q.trim()}” ou ` : 'Tente '}remover um filtro. {category && 'Você também pode buscar em todas as categorias.'}
              </p>
              <div className={s.emptyActions}>
                {filterCount > 0 && <Button onClick={clearAll}>Limpar filtros</Button>}
                {(q || category) && (
                  <Button to="/loja" variant="secondary">Ver todos os produtos</Button>
                )}
              </div>
            </div>
          ) : (
            <ul role="list" className={s.grid}>
              <AnimatePresence initial={false} mode="popLayout">
                {results.map((p, i) => (
                  <motion.li
                    key={p.slug}
                    layout={!reduced}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.45, delay: Math.min(i, 8) * 0.035, ease: [0.16, 1, 0.3, 1] } }}
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                    transition={{ layout: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
                  >
                    <ProductCard product={p} eager={i < 3} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>

      <FilterSheet open={sheet} onClose={() => setSheet(false)} count={results.length} onClear={clearAll} hasFilters={filterCount > 0}>
        {filters}
      </FilterSheet>
    </div>
  )
}

/* ---------- busca com atraso curto, sincronizada com a URL ---------- */

function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [local, setLocal] = useState(value)
  useEffect(() => setLocal(value), [value])
  useEffect(() => {
    if (local === value) return
    const t = window.setTimeout(() => onChange(local), 220)
    return () => window.clearTimeout(t)
  }, [local]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={s.search} role="search">
      <label htmlFor="busca-loja" className="sr-only">Buscar na loja</label>
      <Search aria-hidden="true" />
      <input id="busca-loja" type="search" value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Buscar produto ou sabor" autoComplete="off" enterKeyHint="search" />
      {local && (
        <button type="button" onClick={() => { setLocal(''); onChange('') }} aria-label="Limpar busca">
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/* ---------- grupos de filtro (barra lateral e painel do celular) ---------- */

interface FiltersProps {
  formatOptions: Format[]
  formats: Format[]
  onFormat: (f: Format) => void
  flavorOptions: [string, string][]
  flavors: string[]
  onFlavor: (f: string) => void
  price: string
  onPrice: (p: string) => void
  onlyAvailable: boolean
  onAvailable: (v: boolean) => void
}

function Filters(p: FiltersProps) {
  return (
    <div className={s.filters}>
      {p.formatOptions.length > 1 && (
        <fieldset>
          <legend>Formato</legend>
          {p.formatOptions.map((f) => (
            <label key={f} className={s.check}>
              <input type="checkbox" checked={p.formats.includes(f)} onChange={() => p.onFormat(f)} />
              <span>{formatLabels[f]}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend>Preço</legend>
        <div className={s.pills}>
          {PRICES.map((o) => (
            <button key={o.id} type="button" aria-pressed={p.price === o.id} onClick={() => p.onPrice(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>
      {p.flavorOptions.length > 0 && (
        <fieldset>
          <legend>Sabor</legend>
          {p.flavorOptions.map(([id, name]) => (
            <label key={id} className={s.check}>
              <input type="checkbox" checked={p.flavors.includes(id)} onChange={() => p.onFlavor(id)} />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend>Disponibilidade</legend>
        <label className={s.switch}>
          <input type="checkbox" role="switch" checked={p.onlyAvailable} onChange={(e) => p.onAvailable(e.target.checked)} />
          <span aria-hidden="true" className={s.track} />
          <span>Mostrar só produtos disponíveis</span>
        </label>
      </fieldset>
    </div>
  )
}

function FilterSheet({ open, onClose, count, onClear, hasFilters, children }: { open: boolean; onClose: () => void; count: number; onClear: () => void; hasFilters: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, open, onClose)
  useScrollLock(open)
  return (
    <AnimatePresence>
      {open && <motion.div key="bd" className={s.sheetBackdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />}
      {open && (
        <motion.div
          key="sheet"
          ref={ref}
          className={s.sheet}
          role="dialog"
          aria-modal="true"
          aria-labelledby="filtros-titulo"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 380, damping: 40 }}
        >
          <div className={s.sheetHead}>
            <h2 id="filtros-titulo" className="headline">Filtros</h2>
            <button type="button" onClick={onClose} aria-label="Fechar filtros" className={s.sheetClose}>
              <X aria-hidden="true" />
            </button>
          </div>
          <div className={s.sheetBody}>{children}</div>
          <div className={s.sheetFoot}>
            <button type="button" className={s.clear} onClick={onClear} disabled={!hasFilters}>Limpar</button>
            <Button onClick={onClose} full>
              {`Ver ${count} ${count === 1 ? 'resultado' : 'resultados'}`}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export type { CategorySlug }
