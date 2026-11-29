import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { CartDrawer } from './components/CartDrawer'
import { Toast } from './components/Toast'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductPage from './pages/Product'
import About from './pages/About'
import Faq from './pages/Faq'
import Checkout from './pages/Checkout'
import Policy from './pages/Policy'
import NotFound from './pages/NotFound'
import { useUI } from './store/ui'

const RenderStage = lazy(() => import('./three/RenderStage'))

const scrollMemory = new Map<string, number>()
let booted = false

/** Rolagem e foco ao trocar de página (SPA acessível). */
function PageFrame({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navType = useNavigationType()
  useEffect(() => {
    const first = !booted
    booted = true
    const saved = scrollMemory.get(location.key)
    if (navType === 'POP' && saved !== undefined) window.scrollTo(0, saved)
    else if (!first) window.scrollTo(0, 0)
    if (!first) {
      const h1 = document.querySelector<HTMLElement>('main h1')
      if (h1) {
        h1.setAttribute('tabindex', '-1')
        h1.focus({ preventScroll: true })
      }
    }
    const onScroll = () => scrollMemory.set(location.key, window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [location.key]) // eslint-disable-line react-hooks/exhaustive-deps
  return <>{children}</>
}

function Shell() {
  const location = useLocation()
  const reduced = useUI((s) => s.reducedMotion)
  if (import.meta.env.DEV && location.pathname === '/__render') {
    return (
      <Suspense fallback={null}>
        <RenderStage />
      </Suspense>
    )
  }
  // a troca de página só anima entre seções diferentes (filtros da loja não remontam a página)
  const pageKey = location.pathname.startsWith('/loja') ? '/loja' : location.pathname
  return (
    <>
      <a href="#conteudo" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('conteudo')?.focus() }}>
        Pular para o conteúdo
      </a>
      <Header />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={pageKey}
          id="conteudo"
          tabIndex={-1}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } }}
          exit={{ opacity: 0, transition: { duration: 0.16 } }}
          style={{ outline: 'none' }}
        >
          <PageFrame>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/loja" element={<Shop />} />
              <Route path="/loja/:categoria" element={<Shop />} />
              <Route path="/produto/:slug" element={<ProductPage />} />
              <Route path="/marca" element={<About />} />
              <Route path="/duvidas" element={<Faq />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/politicas/:slug" element={<Policy />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </PageFrame>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <CartDrawer />
      <Toast />
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
