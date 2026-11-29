import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Menu, Search, ShoppingBag, X } from 'lucide-react'
import { categories, productsIn, products } from '../data/products'
import { countOf, useCart } from '../store/cart'
import { useFocusTrap, useScrollLock } from '../lib/useFocusTrap'
import { ProductImage } from './ProductImage'
import { SearchOverlay } from './SearchOverlay'
import { Wordmark } from './Wordmark'
import s from './Header.module.css'

const NAV = [
  { to: '/loja', label: 'Loja' },
  { to: '/marca', label: 'A marca' },
  { to: '/duvidas', label: 'Dúvidas' },
]

export function Header() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const [scrolled, setScrolled] = useState(false)
  const [mega, setMega] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [search, setSearch] = useState(false)
  const count = useCart((st) => countOf(st.lines))
  const openCart = useCart((st) => st.setOpen)
  const megaRef = useRef<HTMLDivElement>(null)
  const megaBtn = useRef<HTMLButtonElement>(null)
  const mobileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // fecha menus ao trocar de página
  useEffect(() => {
    setMega(false)
    setMobile(false)
    setSearch(false)
  }, [pathname])

  // mega menu: Esc e clique fora
  useEffect(() => {
    if (!mega) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMega(false)
        megaBtn.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (!megaRef.current?.contains(e.target as Node) && !megaBtn.current?.contains(e.target as Node)) setMega(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [mega])

  const closeMobile = useCallback(() => setMobile(false), [])
  useFocusTrap(mobileRef, mobile, closeMobile)
  useScrollLock(mobile)

  const transparent = isHome && !scrolled && !mega
  const cls = [s.top, transparent ? s.transparent : s.solid, scrolled ? s.scrolled : ''].join(' ')

  return (
    <>
      <div className={cls}>
        <p className={s.strip}>
          <span className={s.stripLong}>Protótipo com marca e produtos demonstrativos. Nenhum pedido ou pagamento é processado.</span>
          <span className={s.stripShort}>Protótipo: marca e produtos demonstrativos.</span>
        </p>
        <header className={s.header}>
          <div className={`wrap ${s.row}`}>
            <Link to="/" className={s.logo} aria-label="Ímpeto, página inicial">
              <Wordmark />
            </Link>

            <nav className={s.nav} aria-label="Principal">
              <ul role="list">
                <li>
                  <NavLink to="/loja" className={({ isActive }) => (isActive ? s.active : '')}>
                    Loja
                  </NavLink>
                </li>
                <li>
                  <button
                    ref={megaBtn}
                    type="button"
                    aria-expanded={mega}
                    aria-controls="mega-menu"
                    onClick={() => setMega((m) => !m)}
                    className={mega ? s.active : ''}
                  >
                    Categorias <ChevronDown aria-hidden="true" className={s.chev} />
                  </button>
                </li>
                {NAV.slice(1).map((n) => (
                  <li key={n.to}>
                    <NavLink to={n.to} className={({ isActive }) => (isActive ? s.active : '')}>
                      {n.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className={s.actions}>
              <button type="button" className={s.iconBtn} onClick={() => setSearch(true)} aria-label="Buscar produtos">
                <Search aria-hidden="true" />
                <span className={s.iconLabel}>Buscar</span>
              </button>
              <button
                type="button"
                className={`${s.iconBtn} ${s.cart}`}
                onClick={() => openCart(true)}
                aria-label={`Abrir carrinho, ${count} ${count === 1 ? 'item' : 'itens'}`}
              >
                <ShoppingBag aria-hidden="true" />
                <span className={s.iconLabel}>Carrinho</span>
                <AnimatePresence initial={false} mode="popLayout">
                  {count > 0 && (
                    <motion.span
                      key={count}
                      className={`${s.badge} num`}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                      aria-hidden="true"
                    >
                      {count}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              <button
                type="button"
                className={`${s.iconBtn} ${s.menuBtn}`}
                onClick={() => setMobile(true)}
                aria-label="Abrir menu"
                aria-expanded={mobile}
                aria-controls="mobile-menu"
              >
                <Menu aria-hidden="true" />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mega && (
              <motion.div
                id="mega-menu"
                ref={megaRef}
                className={s.mega}
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className={`wrap ${s.megaGrid}`}>
                  <ul role="list" className={s.megaList}>
                    {categories.map((c, i) => {
                      const first = productsIn(c.slug)[0]
                      return (
                        <motion.li
                          key={c.slug}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.04 * i, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <Link to={`/loja/${c.slug}`} className={s.megaItem}>
                            <span className={s.megaThumb}>
                              <ProductImage product={first} angle="frente" size={160} alt="" />
                            </span>
                            <span className={s.megaText}>
                              <span className={s.megaName}>{c.name}</span>
                              <span className={s.megaBlurb}>{c.blurb}</span>
                            </span>
                            <span className={`${s.megaCount} num`}>{productsIn(c.slug).length}</span>
                          </Link>
                        </motion.li>
                      )
                    })}
                  </ul>
                  <div className={s.megaAside}>
                    <p className="headline">Todos os {products.length} produtos em uma página, com filtros.</p>
                    <Link to="/loja" className="link">Ver a loja completa</Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>
      </div>

      <AnimatePresence>
        {mobile && (
          <motion.div
            className={s.sheetBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeMobile}
          />
        )}
        {mobile && (
          <motion.div
            id="mobile-menu"
            ref={mobileRef}
            className={s.sheet}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
          >
            <div className={s.sheetHead}>
              <Wordmark />
              <button type="button" className={s.iconBtn} onClick={closeMobile} aria-label="Fechar menu">
                <X aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Menu principal">
              <ul role="list" className={s.sheetNav}>
                {[{ to: '/', label: 'Início' }, ...NAV].map((n) => (
                  <li key={n.to}>
                    <NavLink to={n.to} end className={({ isActive }) => (isActive ? s.active : '')}>
                      {n.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <p className={s.sheetLabel}>Categorias</p>
              <ul role="list" className={s.sheetCats}>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link to={`/loja/${c.slug}`}>
                      <span>{c.name}</span>
                      <span className="num muted">{productsIn(c.slug).length}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <p className={s.sheetNote}>Marca e produtos demonstrativos, criados para este protótipo.</p>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  )
}
