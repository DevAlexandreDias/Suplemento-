import { Breadcrumbs } from '../components/Breadcrumbs'
import { Button } from '../components/Button'
import { ProductImage } from '../components/ProductImage'
import { productBySlug } from '../data/products'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import s from './About.module.css'

const PRINCIPLES = [
  {
    title: 'O que é, na frente',
    text: 'Nome do produto, tipo de proteína ou ingrediente principal e tamanho da porção ficam no painel frontal, em letra grande.',
  },
  {
    title: 'Dose em número',
    text: 'Quando um ingrediente importa, ele aparece em gramas ou miligramas por porção. Nada de “mistura exclusiva” sem quantidade.',
  },
  {
    title: 'Sem promessa de resultado',
    text: 'Suplemento não substitui alimentação, treino nem acompanhamento profissional. A comunicação da marca não diz o contrário.',
  },
]

export default function About() {
  useDocumentTitle('A marca')
  const family = ['creatina-monohidratada', 'whey-isolado', 'pre-treino'].map((x) => productBySlug(x)!)
  return (
    <div className={s.page}>
      <div className="wrap">
        <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'A marca' }]} />
        <h1 className={`display ${s.title}`}>Sem letra miúda.</h1>
        <p className={s.lede}>
          A Ímpeto parte de uma ideia simples: quem treina todo dia merece saber exatamente o que está colocando na
          coqueteleira. Por isso cada rótulo segue a mesma ordem, e cada página de produto repete o que está no pote.
        </p>
      </div>

      <section className={s.family} aria-label="Linha de produtos">
        <div className={s.familyRow}>
          {family.map((p, i) => (
            <div key={p.slug} className={s.familyItem} data-i={i}>
              <ProductImage product={p} angle="frente" size={900} alt={`${p.name}, embalagem demonstrativa`} />
            </div>
          ))}
        </div>
      </section>

      <section className="wrap" aria-labelledby="principios">
        <h2 id="principios" className={`headline ${s.h2}`}>Como os rótulos são feitos</h2>
        <ul role="list" className={s.principles}>
          {PRINCIPLES.map((p) => (
            <li key={p.title}>
              <h3 className={s.pTitle}>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`wrap ${s.demo}`} aria-labelledby="demo">
        <h2 id="demo" className="headline">Sobre esta demonstração</h2>
        <p>
          Ímpeto é uma marca fictícia criada para apresentar a experiência da loja. Os produtos, preços, estoques e tabelas
          nutricionais são ilustrativos. As embalagens foram modeladas em 3D e as fotos do catálogo são renderizadas a partir
          desse modelo.
        </p>
        <p>
          Para publicar com a marca real, a loja precisa enviar o logotipo, a arte final dos rótulos, as fotos ou modelos
          das embalagens, a lista de produtos com preços e as tabelas nutricionais aprovadas.
        </p>
        <Button to="/loja">Explorar suplementos</Button>
      </section>
    </div>
  )
}
