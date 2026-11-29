import { Minus, Plus } from 'lucide-react'
import s from './QtyStepper.module.css'

interface Props {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  label: string
  size?: 'sm' | 'md'
}

export function QtyStepper({ value, onChange, min = 1, max = 10, label, size = 'md' }: Props) {
  return (
    <div className={`${s.stepper} ${s[size]}`} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Diminuir quantidade">
        <Minus aria-hidden="true" />
      </button>
      <output className="num" aria-live="polite" aria-label={`Quantidade: ${value}`}>{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Aumentar quantidade">
        <Plus aria-hidden="true" />
      </button>
    </div>
  )
}
