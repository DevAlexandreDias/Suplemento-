import { Link } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import { categories } from '../data/products'
import { policies, store } from '../data/site'
import { Wordmark } from './Wordmark'
import s from './Footer.module.css'

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={`wrap ${s.grid}`}>
        <div className={s.brand}>
          <Wordmark className={s.mark} />
          <p>Suplementos com rótulo claro e dose informada.</p>
          <p className={s.demo}>
            Ímpeto é uma marca demonstrativa criada para este protótipo. Produtos, preços e tabelas nutricionais são
            ilustrativos.
          </p>
        </div>

        <nav aria-labelledby="f-loja">
          <h2 id="f-loja" className={s.h}>Loja</h2>
          <ul role="list">
            {categories.map((c) => (
              <li key={c.slug}><Link to={`/loja/${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="f-ajuda">
          <h2 id="f-ajuda" className={s.h}>Ajuda</h2>
          <ul role="list">
            <li><Link to="/duvidas">Dúvidas frequentes</Link></li>
            {policies.slice(0, 3).map((p) => (
              <li key={p.slug}><Link to={`/politicas/${p.slug}`}>{p.title}</Link></li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="f-marca">
          <h2 id="f-marca" className={s.h}>Institucional</h2>
          <ul role="list">
            <li><Link to="/marca">Sobre a Ímpeto</Link></li>
            {policies.slice(3).map((p) => (
              <li key={p.slug}><Link to={`/politicas/${p.slug}`}>{p.title}</Link></li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={s.h}>Atendimento</h2>
          <ul role="list" className={s.contact}>
            <li>WhatsApp {store.whatsapp} <span className={s.todo}>a preencher</span></li>
            <li>{store.email} <span className={s.todo}>a preencher</span></li>
            <li>{store.hours}</li>
          </ul>
          <h2 className={s.h}>Redes sociais</h2>
          <ul role="list" className={s.contact}>
            {store.socials.map((n) => (
              <li key={n}>{n} <span className={s.todo}>link a configurar</span></li>
            ))}
          </ul>
        </div>
      </div>

      <div className={`wrap ${s.bottom}`}>
        <p className={s.legal}>
          <span>{store.name}</span>
          <span>CNPJ {store.cnpj}</span>
          <span>{store.address}</span>
        </p>
        <p>Pagamento por Pix, cartão e boleto quando a loja integrar um gateway.</p>
        <button type="button" className={s.top} onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
          <ArrowUp aria-hidden="true" /> Voltar ao topo
        </button>
      </div>
      <div className={s.giant} aria-hidden="true">TODO DIA</div>
    </footer>
  )
}
