import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Info } from 'lucide-react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Button } from '../components/Button'
import { ProductImage } from '../components/ProductImage'
import { productBySlug } from '../data/products'
import { money } from '../lib/format'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { resolveLines, useCart } from '../store/cart'
import s from './Checkout.module.css'

/* ---------- máscaras e validações brasileiras ---------- */
const digits = (v: string) => v.replace(/\D/g, '')
const maskCPF = (v: string) =>
  digits(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
const maskPhone = (v: string) => {
  const d = digits(v).slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}
const maskCEP = (v: string) => {
  const d = digits(v).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}
function validCPF(v: string) {
  const d = digits(v)
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false
  const calc = (len: number) => {
    let sum = 0
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i)
    const r = (sum * 10) % 11
    return r === 10 ? 0 : r
  }
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10])
}

type Field = 'nome' | 'email' | 'celular' | 'cpf' | 'cep' | 'rua' | 'numero' | 'complemento' | 'bairro' | 'cidade' | 'uf'
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')

const RULES: Partial<Record<Field, (v: string) => string>> = {
  nome: (v) => (v.trim().split(/\s+/).length < 2 ? 'Digite nome e sobrenome.' : ''),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'E-mail inválido: confira o @ e o domínio.'),
  celular: (v) => (digits(v).length === 11 ? '' : 'Celular com DDD: 11 dígitos.'),
  cpf: (v) => (validCPF(v) ? '' : 'CPF inválido: confira os 11 dígitos.'),
  cep: (v) => (digits(v).length === 8 ? '' : 'CEP incompleto: 8 dígitos.'),
  rua: (v) => (v.trim() ? '' : 'Informe a rua.'),
  numero: (v) => (v.trim() ? '' : 'Informe o número ou “s/n”.'),
  bairro: (v) => (v.trim() ? '' : 'Informe o bairro.'),
  cidade: (v) => (v.trim() ? '' : 'Informe a cidade.'),
  uf: (v) => (v ? '' : 'Escolha o estado.'),
}

const SHIPPING = [
  { id: 'economica', label: 'Econômica', days: '6 a 11 dias úteis', price: 1990 },
  { id: 'expressa', label: 'Expressa', days: '2 a 4 dias úteis', price: 3490 },
]
const PAYMENTS = [
  { id: 'pix', label: 'Pix', note: 'O QR Code e o código copia e cola aparecem depois de finalizar.' },
  { id: 'cartao', label: 'Cartão de crédito', note: 'Os dados do cartão são digitados no ambiente seguro do gateway, não neste site.' },
  { id: 'boleto', label: 'Boleto', note: 'Compensação em até 3 dias úteis. O pedido é separado depois da compensação.' },
]
const STEPS = ['Entrega', 'Pagamento', 'Revisão']

export default function Checkout() {
  useDocumentTitle('Finalizar compra')
  const raw = useCart((st) => st.lines)
  const lines = resolveLines(raw)
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)
  const [data, setData] = useState<Record<Field, string>>({ nome: '', email: '', celular: '', cpf: '', cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' })
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [ship, setShip] = useState(SHIPPING[0].id)
  const [pay, setPay] = useState(PAYMENTS[0].id)

  const subtotal = lines.reduce((n, l) => n + l.total, 0)
  const shipping = SHIPPING.find((x) => x.id === ship)!
  const total = subtotal + shipping.price

  if (!lines.length && !done) {
    return (
      <div className={`wrap ${s.page}`}>
        <h1 className={`headline ${s.title}`}>Seu carrinho está vazio.</h1>
        <p className={s.muted}>Adicione produtos para finalizar a compra.</p>
        <div><Button to="/loja">Explorar suplementos</Button></div>
      </div>
    )
  }

  const set = (f: Field, v: string) => {
    const masked = f === 'cpf' ? maskCPF(v) : f === 'celular' ? maskPhone(v) : f === 'cep' ? maskCEP(v) : v
    setData((d) => ({ ...d, [f]: masked }))
    if (errors[f]) setErrors((e) => ({ ...e, [f]: RULES[f]?.(masked) ?? '' }))
  }
  const blur = (f: Field) => setErrors((e) => ({ ...e, [f]: RULES[f]?.(data[f]) ?? '' }))

  const nextFromAddress = (e: FormEvent) => {
    e.preventDefault()
    const found: Partial<Record<Field, string>> = {}
    ;(Object.keys(RULES) as Field[]).forEach((f) => {
      const msg = RULES[f]!(data[f])
      if (msg) found[f] = msg
    })
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`co-${first}`)?.focus()
      return
    }
    go(1)
  }
  const go = (n: number) => {
    setStep(n)
    requestAnimationFrame(() => document.getElementById('etapa-titulo')?.focus())
  }

  const field = (f: Field, label: string, props: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur'> = {}, optional = false) => (
    <Input {...props} id={`co-${f}`} label={label} optional={optional} value={data[f]} error={errors[f]} onChange={(v) => set(f, v)} onBlur={() => blur(f)} />
  )

  return (
    <div className={`wrap ${s.page}`}>
      <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'Carrinho' }, { label: 'Finalizar compra' }]} />
      <h1 className={`headline ${s.title}`}>Finalizar compra</h1>
      <p className={s.notice}>
        <Info aria-hidden="true" /> Checkout demonstrativo: nenhum pedido é criado e nenhum pagamento é processado.
      </p>

      <button type="button" className={s.mobileTotal} onClick={() => document.getElementById('resumo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
        <span>{lines.reduce((n, l) => n + l.qty, 0)} itens</span>
        <strong className="num">Total {money(total)}</strong>
        <span className={s.mobileLink}>Ver resumo</span>
      </button>

      <ol className={s.steps} aria-label="Etapas">
        {STEPS.map((label, i) => (
          <li key={label} data-state={i < step ? 'done' : i === step ? 'current' : 'next'} aria-current={i === step ? 'step' : undefined}>
            <span className={`${s.stepNum} num`} aria-hidden="true">{i < step ? <Check /> : i + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <div className={s.layout}>
        <div className={s.main}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={done ? 'fim' : step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
              {done ? (
                <section className={s.end} aria-labelledby="etapa-titulo">
                  <h2 id="etapa-titulo" tabIndex={-1} className="headline">Fim da demonstração</h2>
                  <p>
                    Em produção, este botão enviaria o pedido para o gateway de pagamento escolhido pela loja, e a próxima tela
                    mostraria o Pix, o boleto ou o resultado do cartão.
                  </p>
                  <p><strong>Nenhum pedido foi criado e nenhum valor foi cobrado.</strong> Seu carrinho continua salvo neste navegador.</p>
                  <div className={s.actions}>
                    <Button to="/loja">Voltar à loja</Button>
                    <Button variant="secondary" onClick={() => { setDone(false); go(2) }}>Revisar de novo</Button>
                  </div>
                </section>
              ) : step === 0 ? (
                <form onSubmit={nextFromAddress} noValidate aria-labelledby="etapa-titulo" className={s.form}>
                  <h2 id="etapa-titulo" tabIndex={-1} className={s.h2}>Seus dados e endereço</h2>
                  <fieldset>
                    <legend>Contato</legend>
                    {field('nome', 'Nome completo', { autoComplete: 'name' })}
                    <div className={s.row2}>
                      {field('email', 'E-mail', { type: 'email', autoComplete: 'email', inputMode: 'email' })}
                      {field('celular', 'Celular com DDD', { type: 'tel', autoComplete: 'tel-national', inputMode: 'tel', placeholder: '(00) 00000-0000' })}
                    </div>
                    {field('cpf', 'CPF', { inputMode: 'numeric', placeholder: '000.000.000-00' })}
                  </fieldset>
                  <fieldset>
                    <legend>Endereço de entrega</legend>
                    <div className={s.row2}>
                      {field('cep', 'CEP', { inputMode: 'numeric', autoComplete: 'postal-code', placeholder: '00000-000' })}
                      <p className={s.hint}>Com a integração dos Correios ou ViaCEP, rua, bairro e cidade são preenchidos pelo CEP.</p>
                    </div>
                    {field('rua', 'Rua', { autoComplete: 'address-line1' })}
                    <div className={s.row2}>
                      {field('numero', 'Número', { inputMode: 'numeric' })}
                      {field('complemento', 'Complemento', { autoComplete: 'address-line2' }, true)}
                    </div>
                    <div className={s.row3}>
                      {field('bairro', 'Bairro')}
                      {field('cidade', 'Cidade', { autoComplete: 'address-level2' })}
                      <div className={s.field} data-invalid={!!errors.uf || undefined}>
                        <label htmlFor="co-uf">Estado</label>
                        <select id="co-uf" value={data.uf} onChange={(e) => set('uf', e.target.value)} onBlur={() => blur('uf')} autoComplete="address-level1" aria-invalid={!!errors.uf || undefined} aria-describedby={errors.uf ? 'co-uf-err' : undefined}>
                          <option value="">UF</option>
                          {UFS.map((u) => <option key={u}>{u}</option>)}
                        </select>
                        {errors.uf && <p id="co-uf-err" className={s.err}>{errors.uf}</p>}
                      </div>
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>Forma de entrega</legend>
                    <Choices name="frete" value={ship} onChange={setShip} options={SHIPPING.map((o) => ({ id: o.id, label: o.label, meta: `${o.days}, ${money(o.price)}` }))} />
                    <p className={s.hint}>Prazos e valores demonstrativos.</p>
                  </fieldset>
                  <div className={s.actions}>
                    <Button type="submit">Continuar para pagamento</Button>
                  </div>
                </form>
              ) : step === 1 ? (
                <section aria-labelledby="etapa-titulo" className={s.form}>
                  <h2 id="etapa-titulo" tabIndex={-1} className={s.h2}>Pagamento</h2>
                  <fieldset>
                    <legend>Como você quer pagar?</legend>
                    <Choices name="pagamento" value={pay} onChange={setPay} options={PAYMENTS.map((o) => ({ id: o.id, label: o.label, meta: o.note }))} />
                  </fieldset>
                  <div className={s.actions}>
                    <Button onClick={() => go(2)}>Revisar pedido</Button>
                    <Button variant="ghost" onClick={() => go(0)}>Voltar</Button>
                  </div>
                </section>
              ) : (
                <section aria-labelledby="etapa-titulo" className={s.form}>
                  <h2 id="etapa-titulo" tabIndex={-1} className={s.h2}>Revise antes de finalizar</h2>
                  <dl className={s.review}>
                    <Review label="Contato" onEdit={() => go(0)}>
                      {data.nome}<br />{data.email}<br />{data.celular}
                    </Review>
                    <Review label="Entrega" onEdit={() => go(0)}>
                      {data.rua}, {data.numero}{data.complemento && `, ${data.complemento}`}<br />
                      {data.bairro}, {data.cidade}/{data.uf}, CEP {data.cep}<br />
                      {shipping.label}: {shipping.days}
                    </Review>
                    <Review label="Pagamento" onEdit={() => go(1)}>
                      {PAYMENTS.find((p) => p.id === pay)?.label}
                    </Review>
                  </dl>
                  <div className={s.actions}>
                    <Button onClick={() => setDone(true)}>Finalizar pedido (demonstração)</Button>
                    <Button variant="ghost" onClick={() => go(1)}>Voltar</Button>
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <aside className={s.summary} aria-labelledby="resumo">
          <h2 id="resumo" className={s.h2}>Resumo do pedido</h2>
          <ul role="list">
            {lines.map((l) => (
              <li key={l.key} className={s.sumItem}>
                <span className={s.sumThumb}>
                  <ProductImage product={productBySlug(l.slug)!} flavorId={l.flavorId} size={120} alt="" />
                  <span className={`${s.sumQty} num`}>{l.qty}</span>
                </span>
                <span>
                  <Link to={`/produto/${l.slug}`} className={s.sumName}>{l.name}</Link>
                  <span className={s.sumMeta}>{l.flavor !== 'Sem sabor' ? `${l.flavor}, ` : ''}{l.size}</span>
                </span>
                <span className="num">{money(l.total)}</span>
              </li>
            ))}
          </ul>
          <dl className={s.totals}>
            <div><dt>Subtotal</dt><dd className="num">{money(subtotal)}</dd></div>
            <div><dt>Frete ({shipping.label.toLowerCase()})</dt><dd className="num">{money(shipping.price)}</dd></div>
            <div className={s.total}><dt>Total</dt><dd className="num">{money(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  )
}

function Input({ id, label, value, error, onChange, onBlur, optional, ...rest }: { id: string; label: string; value: string; error?: string; onChange: (v: string) => void; onBlur: () => void; optional?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'onBlur' | 'value'>) {
  return (
    <div className={s.field} data-invalid={!!error || undefined}>
      <label htmlFor={id}>
        {label} {optional && <span className={s.opt}>(opcional)</span>}
      </label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-err` : undefined} {...rest} />
      {error && <p id={`${id}-err`} className={s.err}>{error}</p>}
    </div>
  )
}

function Choices({ name, value, onChange, options }: { name: string; value: string; onChange: (v: string) => void; options: { id: string; label: string; meta: string }[] }) {
  const uid = useId()
  return (
    <div className={s.choices}>
      {options.map((o) => (
        <label key={o.id} className={s.choice}>
          <input type="radio" name={`${uid}-${name}`} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span className={s.radio} aria-hidden="true" />
          <span>
            <strong>{o.label}</strong>
            <span>{o.meta}</span>
          </span>
        </label>
      ))}
    </div>
  )
}

function Review({ label, children, onEdit }: { label: string; children: ReactNode; onEdit: () => void }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
      <dd><button type="button" className={s.edit} onClick={onEdit}>Alterar {label.toLowerCase()}</button></dd>
    </div>
  )
}
