import { AccordionItem } from '../components/Accordion'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { faq } from '../data/faq'
import { store } from '../data/site'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import s from './Simple.module.css'

export default function Faq() {
  useDocumentTitle('Dúvidas frequentes')
  return (
    <div className={`wrap ${s.page}`}>
      <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'Dúvidas' }]} />
      <h1 className={`display ${s.title}`} style={{ fontSize: 'clamp(4rem, 14vw, 11rem)' }}>Dúvidas</h1>
      <p className={s.lede}>Pedidos, trocas, produtos e pagamento. Respostas marcadas com “a confirmar” dependem das regras da loja.</p>
      <div className={s.groups}>
        {faq.map((g) => (
          <section key={g.title} className={s.group} aria-labelledby={`g-${g.title}`}>
            <h2 id={`g-${g.title}`} className="headline">{g.title}</h2>
            <div>
              {g.items.map((it) => (
                <AccordionItem key={it.q} title={it.q}>
                  <p>{it.a}</p>
                  {it.todo && <span className={s.tag}>A confirmar pela loja</span>}
                </AccordionItem>
              ))}
            </div>
          </section>
        ))}
      </div>
      <aside className={s.contact} aria-labelledby="ainda">
        <h2 id="ainda" className="headline">Ainda com dúvida?</h2>
        <p>Atendimento por WhatsApp {store.whatsapp} ou {store.email}, {store.hours.toLowerCase()}.</p>
        <p style={{ fontSize: 'var(--t-sm)', color: 'var(--aco-claro)' }}>Contatos demonstrativos: a loja precisa informar os canais reais.</p>
      </aside>
    </div>
  )
}
