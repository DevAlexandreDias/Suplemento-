import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { Button } from '../components/Button'
import { ProductCard, tintOf } from '../components/ProductCard'
import { ProductImage } from '../components/ProductImage'
import { AccordionItem } from '../components/Accordion'
import { categories, productBySlug, productsIn, products } from '../data/products'
import { faq } from '../data/faq'
import { money } from '../lib/format'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { hasWebGL } from '../lib/webgl'
import { renderSrc } from '../lib/renders'
import { useUI } from '../store/ui'
import { bgAt, clamp01, lineIndex, LINES, smooth, stage } from '../three/stage'
import s from './Home.module.css'

gsap.registerPlugin(ScrollTrigger)
const HeroScene = lazy(() => import('../three/HeroScene'))

export default function Home() {
  useDocumentTitle('')
  // recalcula as posições de rolagem quando fontes e imagens terminam de carregar
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)
    document.fonts?.ready.then(refresh)
    const t = window.setTimeout(refresh, 1500)
    return () => {
      window.removeEventListener('load', refresh)
      window.clearTimeout(t)
    }
  }, [])
  return (
    <>
      <Stage />
      <CategoryIndex />
      <Starters />
      <OpenLabel />
      <FaqTeaser />
    </>
  )
}

/* =================================================================
   Hero + linhas: uma cena 3D fixa (sticky) atravessada pela rolagem
   ================================================================= */

function Stage() {
  const root = useRef<HTMLDivElement>(null)
  const sticky = useRef<HTMLDivElement>(null)
  const bg = useRef<HTMLDivElement>(null)
  const giant = useRef<HTMLDivElement>(null)
  const posters = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLElement>(null)
  const [webgl] = useState(hasWebGL)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)
  const [line, setLine] = useState(0)
  const reduced = useUI((st) => st.reducedMotion)
  const paused = useUI((st) => st.paused)
  const togglePaused = useUI((st) => st.togglePaused)
  const heroProduct = productBySlug(LINES[0].slug)!

  // estado da cena começa do zero a cada visita
  useLayoutEffect(() => {
    stage.h = 0
    stage.f = -1
    stage.ready = false
  }, [])

  const onReady = useCallback(() => setReady(true), [])

  // pausa a renderização 3D quando a cena sai da tela
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '120px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // rolagem → estado da cena, cor de fundo e saída da tipografia gigante
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray<HTMLElement>('[data-word]', giant.current)
      let lastLine = 0
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate(self) {
          const vh = window.innerHeight
          const y = self.progress * (self.end - self.start)
          stage.h = clamp01(y / vh)
          stage.f = y / vh - 1
          if (bg.current) bg.current.style.backgroundColor = bgAt(stage.f)
          const h = stage.h
          if (words[0]) words[0].style.transform = `translate3d(${-h * 28}vw, ${h * 6}vh, 0)`
          if (words[1]) words[1].style.transform = `translate3d(${h * 28}vw, ${h * 6}vh, 0)`
          if (giant.current) giant.current.style.opacity = String(1 - clamp01(h * 1.4))
          // sem WebGL: a imagem faz o mesmo caminho do pote 3D (2.5D)
          if (posters.current && !webgl) {
            const w = smooth(0.25, 0.95, h)
            const exit = smooth(2.0, 2.4, stage.f)
            const mobile = window.innerWidth < 720
            posters.current.style.transform = mobile
              ? `translate(-50%, calc(-50% - ${w * 12}svh - ${exit * 60}svh))`
              : `translate(calc(-50% + ${w * 22}vw), calc(-50% + ${w * 8 - exit * 70}svh)) scale(${1 - 0.15 * w - 0.3 * exit})`
          }
          const li = lineIndex(stage.f)
          if (li !== lastLine) {
            lastLine = li
            setLine(li)
          }
        },
      })

      // cada linha: título sobe por trás de uma máscara, texto entra depois
      gsap.utils.toArray<HTMLElement>('[data-line]').forEach((el) => {
        const title = el.querySelector('[data-reveal]')
        const rest = el.querySelectorAll('[data-after]')
        if (reduced) return
        gsap.timeline({
          scrollTrigger: { trigger: el, start: 'top 62%', end: 'bottom 30%', toggleActions: 'play reverse play reverse' },
        })
          .from(title, { yPercent: 105, duration: 0.8, ease: 'expo.out' })
          .from(rest, { y: 24, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, '-=0.5')
      })

      // entrada do hero (um único momento orquestrado)
      if (!reduced) {
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
        tl.from(words, { yPercent: 40, opacity: 0, duration: 1.6, stagger: 0.12 }, 0.1)
          .from('[data-h1-line]', { yPercent: 110, duration: 1.1, stagger: 0.08 }, 0.55)
          .from('[data-hero-fade]', { y: 16, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out' }, 0.9)
      }
    }, root)
    return () => ctx.revert()
  }, [reduced, webgl])

  return (
    <div className={s.stage} ref={root} data-ready={ready || undefined} data-line={line}>
      <div className={s.sticky} ref={sticky}>
        <div className={s.bg} ref={bg} />
        <div className={s.giant} ref={giant} aria-hidden="true">
          <span data-word>Todo</span>
          <span data-word>dia</span>
        </div>
        {/* imagem enquanto o 3D carrega, e alternativa sem WebGL (2.5D) */}
        <div className={s.posters} ref={posters} data-hidden={(webgl && ready) || undefined} aria-hidden="true">
          {LINES.map((l, i) => (
            <img key={l.key} src={renderSrc(l.slug, { angle: 'frente' })} alt="" width={900} height={900} data-on={i === line || undefined} fetchPriority={i === 0 ? 'high' : 'low'} />
          ))}
        </div>
        {webgl && (
          <Suspense fallback={null}>
            <HeroScene eventSource={sticky} active={active} onReady={onReady} />
          </Suspense>
        )}
      </div>

      <section ref={hero} className={s.hero} aria-labelledby="hero-title">
        <div className={`wrap ${s.heroGrid}`}>
          <div className={s.heroCopy}>
            <h1 id="hero-title" className={`headline ${s.h1}`}>
              <span className={s.mask}><span data-h1-line>Força se constrói</span></span>{' '}
              <span className={s.mask}><span data-h1-line>todo dia.</span></span>
            </h1>
            <p className={s.lede} data-hero-fade>
              Rótulo claro, dose informada e nenhuma promessa milagrosa. O resto é treino, comida e sono.
            </p>
            <div className={s.ctas} data-hero-fade>
              <Button to="/loja" tone="cobalt" magnetic>Explorar suplementos</Button>
              <Button to="/#destaques" variant="secondary" tone="cobalt" onClick={(e) => { e.preventDefault(); document.getElementById('destaques')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) }}>
                Ver produtos
              </Button>
            </div>
          </div>

          <div className={s.heroSide}>
            <div className={s.controls} data-hero-fade>
              {webgl && (
                <>
                  <span className={s.hint}>Arraste para girar</span>
                  <button type="button" onClick={() => (stage.nudge = -1)} aria-label="Girar embalagem para a esquerda">
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => (stage.nudge = 1)} aria-label="Girar embalagem para a direita">
                    <ChevronRight aria-hidden="true" />
                  </button>
                </>
              )}
              {!reduced && (
                <button type="button" onClick={togglePaused} aria-pressed={paused} aria-label={paused ? 'Retomar movimento automático' : 'Pausar movimento automático'}>
                  {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                </button>
              )}
            </div>
            <aside className={s.heroCard} data-hero-fade aria-label="Produto em destaque">
              <p className={s.cardName}>{heroProduct.name}</p>
              <p className={s.cardMeta}>
                {heroProduct.sizes[0].label}, {heroProduct.flavors.length} sabores
              </p>
              <p className={`${s.cardPrice} num`}>{money(heroProduct.sizes[0].price)}</p>
              <Link to={`/produto/${heroProduct.slug}`} className="link">Ver produto</Link>
            </aside>

          </div>
        </div>
        <a href="#linhas" className={s.cue} data-hero-fade onClick={(e) => { e.preventDefault(); document.getElementById('linhas')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) }}>
          <span className={s.cueTrack} aria-hidden="true"><span /></span>
          <span>Role para ver as linhas</span>
        </a>
      </section>

      <section id="linhas" className={s.lines} aria-label="Linhas de produto">
        {LINES.map((l) => {
          const count = productsIn(l.category as never).length
          return (
            <article key={l.key} className={s.line} data-line data-tone={l.fg}>
              <div className="wrap">
                <div className={s.lineText}>
                  <h2 className={`display ${s.lineTitle}`}>
                    <span className={s.mask}><span data-reveal>{l.title}</span></span>
                  </h2>
                  <p className={s.lineCopy} data-after>{l.copy}</p>
                  <p data-after>
                    <Link to={`/loja/${l.category}`} className={s.lineLink}>
                      {l.link} <span className="num">({count})</span>
                    </Link>
                  </p>
                </div>
              </div>
            </article>
          )
        })}
        <div className={s.exit} aria-hidden="true" />
      </section>
    </div>
  )
}

/* =================================================================
   Índice tipográfico de categorias, com prévia que segue o cursor
   ================================================================= */

function CategoryIndex() {
  const list = useRef<HTMLUListElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<string | null>(null)
  const reduced = useUI((st) => st.reducedMotion)

  useEffect(() => {
    const el = list.current
    const pv = preview.current
    if (!el || !pv || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const xTo = gsap.quickTo(pv, 'x', { duration: reduced ? 0 : 0.55, ease: 'power3.out' })
    const yTo = gsap.quickTo(pv, 'y', { duration: reduced ? 0 : 0.55, ease: 'power3.out' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      xTo(e.clientX - r.left)
      yTo(e.clientY - r.top)
    }
    el.addEventListener('pointermove', move)
    return () => el.removeEventListener('pointermove', move)
  }, [reduced])

  const hovered = categories.find((c) => c.slug === hover)
  const hp = hovered ? productsIn(hovered.slug)[0] : null

  return (
    <section className={s.cats} aria-labelledby="cats-title">
      <div className="wrap">
        <header className={s.catsHead}>
          <h2 id="cats-title" className="headline">Categorias</h2>
          <p className="muted">
            {categories.length} categorias, {products.length} produtos.
          </p>
        </header>
        <div className={s.catsListWrap}>
          <ul role="list" ref={list} className={s.catsList} onPointerLeave={() => setHover(null)}>
            {categories.map((c) => {
              const items = productsIn(c.slug)
              return (
                <li key={c.slug}>
                  <Link to={`/loja/${c.slug}`} className={s.catRow} onPointerEnter={() => setHover(c.slug)} onFocus={() => setHover(null)}>
                    <span className={`display ${s.catName}`}>{c.name}</span>
                    <span className={s.catBlurb}>{c.blurb}</span>
                    <span className={`num ${s.catCount}`}>
                      {items.length} {items.length === 1 ? 'produto' : 'produtos'}
                    </span>
                    <span className={s.catThumb} aria-hidden="true" style={{ background: tintOf(items[0]) }}>
                      <ProductImage product={items[0]} angle="frente" size={200} alt="" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
          <div ref={preview} className={s.preview} data-on={!!hp || undefined} aria-hidden="true">
            {hp && (
              <div className={s.previewInner} style={{ background: tintOf(hp) }} key={hp.slug}>
                <ProductImage product={hp} angle="frente" size={600} alt="" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/* =================================================================
   O básico da prateleira
   ================================================================= */

function Starters() {
  const [feature, ...rest] = ['whey-concentrado', 'creatina-monohidratada', 'pre-treino', 'coqueteleira'].map((x) => productBySlug(x)!)
  return (
    <section id="destaques" className={s.starters} aria-labelledby="starters-title">
      <div className="wrap">
        <header className={s.startersHead}>
          <h2 id="starters-title" className="headline">O básico da prateleira</h2>
          <p>Whey, creatina, pré-treino e a coqueteleira que vai na mochila.</p>
          <Link to="/loja" className="link">Ver todos os produtos</Link>
        </header>
        <div className={s.startersGrid}>
          <ProductCard product={feature} variant="feature" />
          <div className={s.startersRows}>
            {rest.map((p) => (
              <ProductCard key={p.slug} product={p} variant="row" />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* =================================================================
   Rótulo aberto: o compromisso da marca, mostrado no próprio pote
   ================================================================= */

const CALLOUTS = [
  { x: 50, y: 15, side: 'l', title: 'Tampa com lacre', text: 'Rosca serrilhada e lacre interno, para saber se o pote já foi aberto.' },
  { x: 54, y: 47, side: 'r', title: 'Nome e porção na frente', text: 'Tipo de proteína e tamanho da porção, sem letra miúda.' },
  { x: 23, y: 55, side: 'l', title: 'Modo de uso na lateral', text: 'Dose, ingredientes e alérgenos em texto corrido.' },
  { x: 62, y: 73, side: 'r', title: 'Sabor e peso no mesmo painel', text: 'Faixa de cor do sabor e peso líquido lado a lado.' },
] as const

function OpenLabel() {
  const root = useRef<HTMLElement>(null)
  const reduced = useUI((st) => st.reducedMotion)
  const p = productBySlug('whey-isolado')!

  useLayoutEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 60%', once: true } })
      tl.from('[data-pack]', { scale: 0.92, rotate: -4, opacity: 0, duration: 1.2, ease: 'expo.out' })
        .from('[data-dot]', { scale: 0, duration: 0.4, stagger: 0.12, ease: 'back.out(3)' }, 0.4)
        .fromTo('[data-path]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, stagger: 0.12, ease: 'power2.inOut' }, 0.5)
        .from('[data-tag]', { opacity: 0, scale: 0.6, duration: 0.4, stagger: 0.12, ease: 'back.out(2)' }, 0.9)
        .from('[data-note]', { opacity: 0, y: 12, duration: 0.5, stagger: 0.1 }, 0.6)
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section ref={root} className={s.open} aria-labelledby="open-title">
      <div className={`wrap ${s.openGrid}`}>
        <div className={s.openText}>
          <h2 id="open-title" className="display">Rótulo é contrato.</h2>
          <p className={s.openLede}>
            O que está no pote precisa estar escrito no pote, do lado de fora e em letra legível. Toda embalagem segue a
            mesma ordem: o que é, quanto tem por porção, como usar.
          </p>
          <ol role="list" className={s.notes}>
            {CALLOUTS.map((c, i) => (
              <li key={c.title} data-note>
                <span className={`${s.noteNum} num`} aria-hidden="true">{i + 1}</span>
                <span>
                  <strong>{c.title}</strong>
                  <span>{c.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link to="/marca" className="link">Como a marca trabalha</Link>
          <p className={s.openNote}>Rótulo da marca demonstrativa. Na versão final, entra a arte aprovada da loja.</p>
        </div>
        <figure className={s.openFig}>
          <div className={s.openPack} data-pack>
            <ProductImage product={p} angle="frente" size={900} alt="Pote de Whey Isolado com quatro áreas do rótulo numeradas" />
          </div>
          <svg className={s.openLines} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {CALLOUTS.map((c) => (
              <line key={c.title} data-path pathLength={1} x1={c.x} y1={c.y} x2={c.side === 'r' ? 95 : 5} y2={c.y} />
            ))}
          </svg>
          {CALLOUTS.map((c, i) => (
            <span key={c.title} aria-hidden="true">
              <span className={s.dot} data-dot style={{ left: `${c.x}%`, top: `${c.y}%` }} />
              <span className={`${s.tag} num`} data-tag style={{ left: c.side === 'r' ? '95%' : '5%', top: `${c.y}%` }}>{i + 1}</span>
            </span>
          ))}
        </figure>
      </div>
    </section>
  )
}

/* =================================================================
   Dúvidas
   ================================================================= */

function FaqTeaser() {
  const items = [faq[0].items[0], faq[1].items[0], faq[2].items[1], faq[3].items[0]]
  return (
    <section className={s.faq} aria-labelledby="faq-title">
      <div className={`wrap ${s.faqGrid}`}>
        <header>
          <h2 id="faq-title" className="headline">Dúvidas antes de comprar</h2>
          <p className="muted">Entrega, troca, consumo e pagamento.</p>
          <Link to="/duvidas" className="link">Ver todas as dúvidas</Link>
        </header>
        <div>
          {items.map((it) => (
            <AccordionItem key={it.q} title={it.q}>
              <p>{it.a}</p>
            </AccordionItem>
          ))}
        </div>
      </div>
    </section>
  )
}
