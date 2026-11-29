import { useParams } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { policies } from '../data/site'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import NotFound from './NotFound'
import s from './Simple.module.css'

/** O que cada política precisa cobrir. O texto final vem da loja (e do contador/advogado). */
const OUTLINE: Record<string, string[]> = {
  'trocas-e-devolucoes': [
    'Prazo de troca por defeito e por produto avariado no transporte.',
    'Como solicitar: canal, dados do pedido e fotos.',
    'Quem paga o frete de devolução em cada caso.',
    'Prazo e forma de reembolso (Pix, estorno no cartão).',
  ],
  entrega: ['Transportadoras e regiões atendidas.', 'Prazo de postagem após a confirmação do pagamento.', 'Regras de frete grátis, se houver.', 'O que fazer se o pedido atrasar ou for extraviado.'],
  pagamento: ['Gateway contratado e formas aceitas (Pix, cartão, boleto).', 'Parcelamento: número de parcelas e juros.', 'Prazo de compensação do boleto.', 'Emissão de nota fiscal.'],
  privacidade: [
    'Quais dados pessoais são coletados e para quê (LGPD, art. 9º).',
    'Com quem são compartilhados (gateway, transportadora, ferramentas de análise).',
    'Por quanto tempo ficam guardados.',
    'Como o cliente pede acesso, correção ou exclusão, e contato do encarregado.',
  ],
  termos: ['Identificação da empresa (razão social, CNPJ, endereço).', 'Regras de uso do site e da conta.', 'Política de preços e disponibilidade.', 'Foro e legislação aplicável.'],
}

export default function Policy() {
  const { slug = '' } = useParams()
  const policy = policies.find((p) => p.slug === slug)
  useDocumentTitle(policy?.title ?? 'Página não encontrada')
  if (!policy) return <NotFound />
  return (
    <div className={`wrap ${s.page}`}>
      <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: policy.title }]} />
      <h1 className={`headline ${s.title}`}>{policy.title}</h1>
      {slug === 'trocas-e-devolucoes' && (
        <div className={s.prose}>
          <h2>Direito de arrependimento</h2>
          <p>
            Em compras feitas pela internet, você pode desistir em até 7 dias corridos a partir do recebimento do produto,
            sem precisar justificar (Código de Defesa do Consumidor, art. 49). O valor pago, incluindo o frete, é devolvido.
          </p>
        </div>
      )}
      <div className={s.todo}>
        <strong>Texto a ser fornecido pela loja</strong>
        <p>Esta página precisa cobrir:</p>
        <ul className={s.prose}>
          {OUTLINE[slug].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
