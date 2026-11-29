import { useRef, type ReactNode, type MouseEvent, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { useUI } from '../store/ui'
import s from './Button.module.css'

type Variant = 'primary' | 'secondary' | 'ghost'
type Tone = 'dark' | 'light' | 'cobalt'

interface Base {
  children: ReactNode
  variant?: Variant
  /** dark: sobre fundo claro; light: sobre fundo escuro/cobalto */
  tone?: Tone
  magnetic?: boolean
  full?: boolean
  className?: string
  icon?: ReactNode
}
type AsLink = Base & { to: string; onClick?: (e: MouseEvent) => void }
type AsButton = Base & {
  to?: undefined
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
  'aria-describedby'?: string
}

/** Botão com resposta tátil (pressão) e, nos CTAs principais, atração magnética discreta. */
export function Button(props: AsLink | AsButton) {
  const { children, variant = 'primary', tone = 'dark', magnetic, full, className = '', icon } = props
  const inner = useRef<HTMLSpanElement>(null)
  const reduced = useUI((st) => st.reducedMotion)
  const canMagnet = magnetic && !reduced

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!canMagnet || e.pointerType !== 'mouse' || !inner.current) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left - r.width / 2) / r.width
    const y = (e.clientY - r.top - r.height / 2) / r.height
    e.currentTarget.style.transform = `translate(${x * 8}px, ${y * 8}px)`
    inner.current.style.transform = `translate(${x * 5}px, ${y * 4}px)`
  }
  const onLeave = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.transform = ''
    if (inner.current) inner.current.style.transform = ''
  }

  const cls = [s.btn, s[variant], s[tone], full ? s.full : '', className].join(' ')
  const content = (
    <span ref={inner} className={s.inner}>
      {'loading' in props && props.loading ? <span className={s.spinner} aria-hidden="true" /> : icon}
      <span>{children}</span>
    </span>
  )

  if (props.to !== undefined) {
    return (
      <Link to={props.to} className={cls} onPointerMove={onMove} onPointerLeave={onLeave} onClick={props.onClick}>
        {content}
      </Link>
    )
  }
  return (
    <button
      type={props.type ?? 'button'}
      className={cls}
      onClick={props.onClick}
      disabled={props.disabled || props.loading}
      aria-busy={props.loading || undefined}
      aria-describedby={props['aria-describedby']}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {content}
    </button>
  )
}
