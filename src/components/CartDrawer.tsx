import { useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ShoppingBag, Trash2, X } from 'lucide-react'
import { productBySlug } from '../data/products'
import { money } from '../lib/format'
import { useFocusTrap, useScrollLock } from '../lib/useFocusTrap'
import { countOf, MAX_QTY, resolveLines, useCart } from '../store/cart'
import { useUI } from '../store/ui'
import { Button } from './Button'
import { ProductImage } from './ProductImage'
import { QtyStepper } from './QtyStepper'
import s from './CartDrawer.module.css'

export function CartDrawer() {
  const open = useCart((st) => st.open)
  const setOpen = useCart((st) => st.setOpen)
  const rawLines = useCart((st) => st.lines)
  const setQty = useCart((st) => st.setQty)
  const remove = useCart((st) => st.remove)
  const undo = useCart((st) => st.undoRemove)
  const showToast = useUI((st) => st.showToast)
  const panel = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [setOpen])
  useFocusTrap(panel, open, close)
  useScrollLock(open)

  const lines = resolveLines(rawLines)
  const subtotal = lines.reduce((n, l) => n + l.total, 0)
  const count = countOf(rawLines)

  return (
    <AnimatePresence>
      {open && <motion.div key="bd" className={s.backdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />}
      {open && (
        <motion.aside
          key="drawer"
          ref={panel}
          className={s.drawer}
          role="dialog"
          aria-modal="true"
          aria-labelledby="carrinho-titulo"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 40 }}
        >
          <header className={s.head}>
            <h2 id="carrinho-titulo" className="headline">
              Carrinho <span className="num muted">({count})</span>
            </h2>
            <button type="button" className={s.close} onClick={close} aria-label="Fechar carrinho">
              <X aria-hidden="true" />
            </button>
          </header>

          {lines.length === 0 ? (
            <div className={s.empty}>
              <ShoppingBag aria-hidden="true" className={s.emptyIcon} />
              <p className="headline">Seu carrinho está vazio.</p>
              <p className="muted">Os produtos que você adicionar aparecem aqui, com quantidade e subtotal.</p>
              <Button to="/loja" onClick={close}>Explorar suplementos</Button>
            </div>
          ) : (
            <>
              <ul role="list" className={s.list}>
                <AnimatePresence initial={false}>
                  {lines.map((l) => {
                    const p = productBySlug(l.slug)!
                    return (
                      <motion.li
                        key={l.key}
                        layout
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -24, height: 0, paddingBlock: 0, transition: { duration: 0.22 } }}
                        className={s.item}
                      >
                        <Link to={`/produto/${l.slug}`} onClick={close} className={s.thumb} tabIndex={-1} aria-hidden="true">
                          <ProductImage product={p} flavorId={l.flavorId} size={160} alt="" />
                        </Link>
                        <div className={s.info}>
                          <Link to={`/produto/${l.slug}`} onClick={close} className={s.name}>{l.name}</Link>
                          <p className={s.variant}>
                            {l.flavor !== 'Sem sabor' ? `${l.flavor}, ` : ''}{l.size}
                          </p>
                          <div className={s.controls}>
                            <QtyStepper size="sm" value={l.qty} max={MAX_QTY} onChange={(n) => setQty(l.key, n)} label={`Quantidade de ${l.name}`} />
                            <button
                              type="button"
                              className={s.remove}
                              aria-label={`Remover ${l.name} do carrinho`}
                              onClick={() => {
                                remove(l.key)
                                showToast(`${l.name} removido do carrinho.`, { label: 'Desfazer', run: undo })
                              }}
                            >
                              <Trash2 aria-hidden="true" />
                            </button>
                            <p className={`${s.price} num`}>{money(l.total)}</p>
                          </div>
                        </div>
                      </motion.li>
                    )
                  })}
                </AnimatePresence>
              </ul>
              <footer className={s.foot}>
                <dl className={s.totals}>
                  <div>
                    <dt>Subtotal</dt>
                    <dd className="num">{money(subtotal)}</dd>
                  </div>
                  <div className="muted">
                    <dt>Frete</dt>
                    <dd>calculado no checkout</dd>
                  </div>
                </dl>
                <Button to="/checkout" full onClick={close}>Finalizar compra</Button>
                <button type="button" className={s.keep} onClick={close}>Continuar comprando</button>
              </footer>
            </>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
