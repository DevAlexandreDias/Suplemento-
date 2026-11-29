import { lazy, Suspense, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Box, Check, Images, Minus, Plus, RotateCcw, Truck } from 'lucide-react'
import { AccordionItem } from '../components/Accordion'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Button } from '../components/Button'
import { ProductCard, tintOf } from '../components/ProductCard'
import { ProductImage } from '../components/ProductImage'
import { QtyStepper } from '../components/QtyStepper'
import { categoryBySlug, productBySlug, type Product } from '../data/products'
import { money } from '../lib/format'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { hasWebGL } from '../lib/webgl'
import { MAX_QTY, useCart } from '../store/cart'
import { useUI } from '../store/ui'
import type { AngleName } from '../three/Packaging'
import type { ViewerHandle } from '../three/ProductViewer'
import NotFound from './NotFound'
import s from './Product.module.css'

const ProductViewer = lazy(() => import('../three/ProductViewer'))

const ANGLE_LABELS: Record<AngleName, string> = {
  frente: 'Frente',
  lado: 'Modo de uso',
  tabela: 'Tabela',
  tampa: 'Tampa',
}

export default function ProductPage() {
  const { slug = '' } = useParams()
  const product = productBySlug(slug)
  if (!product) return <NotFound />
  // remonta ao trocar de produto (zera sabor, tamanho e visualizador)
  return <ProductView key={product.slug} product={product} />
}

function ProductView({ product: p }: { product: Product }) {
  useDocumentTitle(p.name)
  const category = categoryBySlug(p.category)!
  const firstAvailable = p.flavors.find((f) => !p.soldOut?.includes(f.id)) ?? p.flavors[0]
  const [flavorId, setFlavor] = useState(firstAvailable.id)
  const [sizeId, setSize] = useState(p.sizes[0].id)
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState<'idle' | 'loading' | 'done'>('idle')
  const add = useCart((st) => st.add)
  const openCart = useCart((st) => st.setOpen)
  const showToast = useUI((st) => st.showToast)
  const size = p.sizes.find((x) => x.id === sizeId)!
  const flavor = p.flavors.find((f) => f.id === flavorId)!
  const soldOut = p.soldOut?.includes(flavorId)
  const isAccessory = p.category === 'acessorios'
  const mainBtn = useRef<HTMLDivElement>(null)
  const [showBar, setShowBar] = useState(false)

  useEffect(() => {
    const el = mainBtn.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const addToCart = () => {
    if (soldOut || adding === 'loading') return
    setAdding('loading')
    // atraso curto e intencional: dá tempo de ver o estado "adicionando"
    window.setTimeout(() => {
      add(p.slug, flavorId, sizeId, qty)
      setAdding('done')
      const variant = [flavor.id !== 'sem-sabor' ? flavor.name.toLowerCase() : null, size.label].filter(Boolean).join(', ')
      showToast(`${qty}× ${p.name} (${variant}) adicionado ao carrinho.`, { label: 'Ver carrinho', run: () => openCart(true) })
      window.setTimeout(() => setAdding('idle'), 1800)
    }, 380)
  }

  return (
    <div className={s.page}>
      <div className="wrap">
        <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'Loja', to: '/loja' }, { label: category.name, to: `/loja/${category.slug}` }, { label: p.name }]} />
      </div>

      <div className={`wrap ${s.grid}`}>
        <Showcase product={p} flavorId={flavorId} sizeId={sizeId} />

        <div className={s.info}>
          <p className={s.cat}>
            <Link to={`/loja/${category.slug}`}>{category.name}</Link>
            <span className={s.demo}>Produto demonstrativo</span>
          </p>
          <h1 className={`headline ${s.name}`}>{p.name}</h1>
          <p className={s.summary}>{p.summary}</p>

          <div className={s.priceRow}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={size.price}
                className={`${s.price} num`}
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -14, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              >
                {money(size.price)}
              </motion.p>
            </AnimatePresence>
            <p className={s.priceNote}>Preço ilustrativo. {size.servings ? `${size.servings} porções.` : ''}</p>
          </div>

          <Options
            label={isAccessory ? 'Cor' : 'Sabor'}
            value={flavorId}
            onChange={(v) => setFlavor(v)}
            options={p.flavors.map((f) => ({ id: f.id, label: f.name, swatch: f.swatch, disabled: p.soldOut?.includes(f.id) }))}
          />
          {p.sizes.length > 1 && (
            <Options label="Tamanho" value={sizeId} onChange={setSize} options={p.sizes.map((x) => ({ id: x.id, label: x.label, hint: money(x.price) }))} />
          )}

          <div className={s.buy} ref={mainBtn}>
            <QtyStepper value={qty} onChange={setQty} max={MAX_QTY} label="Quantidade" />
            <Button onClick={addToCart} disabled={soldOut} loading={adding === 'loading'} full magnetic icon={adding === 'done' ? <Check aria-hidden="true" /> : undefined}>
              {soldOut ? 'Sabor esgotado' : adding === 'done' ? 'Adicionado ao carrinho' : adding === 'loading' ? 'Adicionando' : 'Adicionar ao carrinho'}
            </Button>
          </div>
          <p className={s.stock} data-out={soldOut || undefined}>
            <span aria-hidden="true" className={s.stockDot} />
            {soldOut ? `${flavor.name} está esgotado. Escolha outro sabor.` : 'Em estoque (estoque demonstrativo)'}
          </p>

          <ShippingEstimate />

          <div className={s.details}>
            <AccordionItem title="Descrição" defaultOpen level={2}>
              <p>{p.description}</p>
            </AccordionItem>
            <AccordionItem title="Modo de uso" level={2}>
              <p>{p.usage}</p>
            </AccordionItem>
            {p.nutrition && (
              <AccordionItem title="Tabela nutricional" level={2}>
                <NutritionTable product={p} />
              </AccordionItem>
            )}
            <AccordionItem title={isAccessory ? 'Material' : 'Ingredientes e alérgenos'} level={2}>
              <p>{p.ingredients}</p>
            </AccordionItem>
            <AccordionItem title="Avisos" level={2}>
              <ul className={s.warn}>
                {p.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </AccordionItem>
          </div>
        </div>
      </div>

      <section className={`wrap ${s.related}`} aria-labelledby="rel-title">
        <h2 id="rel-title" className="headline">Combina com</h2>
        <ul role="list" className={s.relGrid}>
          {p.related.map((r) => {
            const rp = productBySlug(r)
            return rp ? (
              <li key={r}>
                <ProductCard product={rp} />
              </li>
            ) : null
          })}
        </ul>
      </section>

      {/* barra fixa no celular quando o botão principal sai da tela */}
      <AnimatePresence>
        {showBar && (
          <motion.div className={s.bar} initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }} transition={{ type: 'spring', stiffness: 400, damping: 38 }}>
            <div>
              <p className={s.barName}>{p.name}</p>
              <p className="num">{money(size.price * qty)}</p>
            </div>
            <Button onClick={addToCart} disabled={soldOut} loading={adding === 'loading'}>
              {soldOut ? 'Esgotado' : adding === 'done' ? 'Adicionado' : 'Adicionar'}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- visualizador: 3D e fotos ---------- */

function Showcase({ product: p, flavorId, sizeId }: { product: Product; flavorId: string; sizeId: string }) {
  const [webgl] = useState(hasWebGL)
  const [mode, setMode] = useState<'3d' | 'fotos'>(webgl ? '3d' : 'fotos')
  const [ready, setReady] = useState(false)
  const [photo, setPhoto] = useState<AngleName>('frente')
  const viewer = useRef<ViewerHandle>(null)
  const helpId = useId()

  const onKey = (e: React.KeyboardEvent) => {
    const v = viewer.current
    if (!v) return
    const map: Record<string, () => void> = {
      ArrowLeft: () => v.rotate(-0.35),
      ArrowRight: () => v.rotate(0.35),
      ArrowUp: () => v.rotate(0, 0.2),
      ArrowDown: () => v.rotate(0, -0.2),
      '+': () => v.zoom(1),
      '=': () => v.zoom(1),
      '-': () => v.zoom(-1),
      '0': () => v.reset(),
    }
    const fn = map[e.key]
    if (fn) {
      e.preventDefault()
      fn()
    }
  }

  return (
    <div className={s.showcase}>
      <div className={s.stageBox} style={{ '--tint': tintOf(p) } as React.CSSProperties}>
        {/* foto (também é o pôster enquanto o 3D carrega) */}
        <div className={s.photo} data-hidden={(mode === '3d' && ready) || undefined}>
          <ProductImage product={p} angle={mode === 'fotos' ? photo : undefined} flavorId={mode === '3d' || photo === 'frente' ? flavorId : undefined} eager size={900} />
        </div>

        {webgl && mode === '3d' && (
          <div
            className={s.canvas}
            data-ready={ready || undefined}
            tabIndex={0}
            role="group"
            aria-roledescription="visualizador 3D"
            aria-label={`${p.name} em 3D`}
            aria-describedby={helpId}
            onKeyDown={onKey}
          >
            <Suspense fallback={null}>
              <ProductViewer ref={viewer} product={p} flavorId={flavorId} sizeId={sizeId} onReady={() => setReady(true)} />
            </Suspense>
          </div>
        )}

        {mode === '3d' && !ready && webgl && (
          <div className={s.loading} role="status">
            <span className={s.loadBar}><span /></span>
            Carregando modelo 3D
          </div>
        )}

        <div className={s.modes} role="group" aria-label="Modo de visualização">
          {webgl && (
            <button type="button" aria-pressed={mode === '3d'} onClick={() => setMode('3d')}>
              <Box aria-hidden="true" /> 3D
            </button>
          )}
          <button type="button" aria-pressed={mode === 'fotos'} onClick={() => setMode('fotos')}>
            <Images aria-hidden="true" /> Fotos
          </button>
        </div>

        {mode === '3d' && webgl && (
          <div className={s.tools} role="group" aria-label="Controles do 3D">
            <button type="button" onClick={() => viewer.current?.zoom(-1)} aria-label="Afastar"><Minus aria-hidden="true" /></button>
            <button type="button" onClick={() => viewer.current?.zoom(1)} aria-label="Aproximar"><Plus aria-hidden="true" /></button>
            <button type="button" onClick={() => viewer.current?.reset()} aria-label="Voltar à posição inicial"><RotateCcw aria-hidden="true" /></button>
          </div>
        )}
        <p id={helpId} className={s.help}>
          {mode === '3d'
            ? 'Arraste para girar. Pinça ou Ctrl + rolagem para aproximar. No teclado: setas giram, + e − aproximam.'
            : 'Imagens geradas a partir do modelo 3D da embalagem demonstrativa.'}
        </p>
      </div>

      <div className={s.angles} role="group" aria-label={mode === '3d' ? 'Ir para um lado da embalagem' : 'Escolher foto'}>
        {(Object.keys(ANGLE_LABELS) as AngleName[]).map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={mode === 'fotos' ? photo === a : undefined}
            onClick={() => {
              setPhoto(a)
              if (mode === '3d') viewer.current?.angle(a)
            }}
          >
            <span className={s.angleThumb} style={{ background: tintOf(p) }}>
              <ProductImage product={p} angle={a} size={200} alt="" />
            </span>
            <span>{ANGLE_LABELS[a]}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------- seletores ---------- */

function Options({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { id: string; label: string; swatch?: string; hint?: string; disabled?: boolean }[] }) {
  const name = useId()
  const current = options.find((o) => o.id === value)
  return (
    <fieldset className={s.options}>
      <legend>
        {label}: <strong>{current?.label}</strong>
      </legend>
      <div className={s.optList}>
        {options.map((o) => (
          <label key={o.id} className={s.opt} data-disabled={o.disabled || undefined}>
            <input type="radio" name={name} value={o.id} checked={o.id === value} onChange={() => onChange(o.id)} />
            {o.swatch && <span className={s.swatch} style={{ background: o.swatch }} aria-hidden="true" />}
            <span>{o.label}</span>
            {o.hint && <span className={`${s.optHint} num`}>{o.hint}</span>}
            {o.disabled && <span className={s.optHint}>esgotado</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function NutritionTable({ product: p }: { product: Product }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption>
          Informação nutricional. {p.serving}. <strong>Valores ilustrativos de protótipo</strong>, substituir pela tabela do rótulo aprovado.
        </caption>
        <thead>
          <tr>
            <th scope="col">Nutriente</th>
            <th scope="col">100 g</th>
            <th scope="col">Porção</th>
            <th scope="col">%VD*</th>
          </tr>
        </thead>
        <tbody>
          {p.nutrition!.map((r) => (
            <tr key={r.name} data-indent={r.indent || undefined}>
              <th scope="row">{r.name}</th>
              <td className="num">{r.per100}</td>
              <td className="num">{r.perServing}</td>
              <td className="num">{r.vd}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={s.tableNote}>*Percentual de valores diários fornecidos pela porção.</p>
    </div>
  )
}

/* ---------- frete (estimativa demonstrativa) ---------- */

function ShippingEstimate() {
  const [cep, setCep] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<null | { days: string; price: string }>(null)
  const id = useId()
  const mask = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 8)
    return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const d = cep.replace(/\D/g, '')
    if (d.length !== 8) {
      setError('CEP incompleto: confira os 8 dígitos.')
      setResult(null)
      return
    }
    setError('')
    const region = Number(d[0])
    const days = region <= 1 ? '2 a 4' : region <= 3 ? '3 a 6' : region <= 5 ? '5 a 9' : '6 a 11'
    const price = region <= 1 ? 'R$ 14,90' : region <= 3 ? 'R$ 19,90' : 'R$ 24,90'
    setResult({ days, price })
  }
  return (
    <form className={s.ship} onSubmit={submit} noValidate>
      <label htmlFor={id}>
        <Truck aria-hidden="true" /> Calcular frete
      </label>
      <div className={s.shipRow}>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          value={cep}
          onChange={(e) => setCep(mask(e.target.value))}
          aria-invalid={!!error || undefined}
          aria-describedby={`${id}-msg`}
        />
        <button type="submit">Calcular</button>
      </div>
      <div id={`${id}-msg`} aria-live="polite">
        {error && <p className={s.error}>{error}</p>}
        {result && (
          <p className={s.shipResult}>
            Entrega em {result.days} dias úteis, frete {result.price}. <span className="muted">Estimativa demonstrativa: a loja ainda não integrou transportadora.</span>
          </p>
        )}
      </div>
    </form>
  )
}
