import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { categories } from '../data/products'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import s from './Simple.module.css'

export default function NotFound() {
  useDocumentTitle('Página não encontrada')
  return (
    <div className={`wrap ${s.page}`}>
      <p className={`display ${s.giantNum}`} aria-hidden="true">404</p>
      <h1 className={`headline ${s.title}`}>Esta página não existe.</h1>
      <p className={s.lede}>O endereço pode ter mudado ou ter sido digitado errado. Tente uma categoria ou volte para a loja.</p>
      <ul role="list" className={s.chips}>
        {categories.map((c) => (
          <li key={c.slug}><Link to={`/loja/${c.slug}`}>{c.name}</Link></li>
        ))}
      </ul>
      <div className={s.actions}>
        <Button to="/loja">Ir para a loja</Button>
        <Button to="/" variant="secondary">Página inicial</Button>
      </div>
    </div>
  )
}
