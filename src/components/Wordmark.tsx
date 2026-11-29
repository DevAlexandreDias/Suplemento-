import s from './Wordmark.module.css'

/** Logotipo: ÍMPETO com o acento agudo como barra de marca. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`${s.mark} ${className}`}>
      <span className={s.accent} aria-hidden="true" />
      <span aria-hidden="true">IMPETO</span>
      <span className="sr-only">Ímpeto</span>
    </span>
  )
}
