const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Centavos -> "R$ 139,90" */
export const money = (cents: number) => brl.format(cents / 100)

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
