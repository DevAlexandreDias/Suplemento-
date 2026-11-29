import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { productBySlug } from '../data/products'
import { safeStorage } from '../lib/safeStorage'

export interface CartLine {
  key: string
  slug: string
  flavorId: string
  sizeId: string
  qty: number
}

interface CartState {
  lines: CartLine[]
  open: boolean
  /** Última linha removida, para "Desfazer" */
  removed: { line: CartLine; index: number } | null
  add: (slug: string, flavorId: string, sizeId: string, qty?: number) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  undoRemove: () => void
  clear: () => void
  setOpen: (open: boolean) => void
}

const keyOf = (slug: string, f: string, s: string) => `${slug}|${f}|${s}`
export const MAX_QTY = 10

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      removed: null,
      add: (slug, flavorId, sizeId, qty = 1) =>
        set((st) => {
          const key = keyOf(slug, flavorId, sizeId)
          const found = st.lines.find((l) => l.key === key)
          if (found) {
            return { lines: st.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l)) }
          }
          return { lines: [...st.lines, { key, slug, flavorId, sizeId, qty: Math.min(MAX_QTY, qty) }] }
        }),
      setQty: (key, qty) =>
        set((st) => ({ lines: st.lines.map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : l)) })),
      remove: (key) =>
        set((st) => {
          const index = st.lines.findIndex((l) => l.key === key)
          if (index < 0) return st
          return { lines: st.lines.filter((l) => l.key !== key), removed: { line: st.lines[index], index } }
        }),
      undoRemove: () =>
        set((st) => {
          if (!st.removed) return st
          const lines = [...st.lines]
          lines.splice(st.removed.index, 0, st.removed.line)
          return { lines, removed: null }
        }),
      clear: () => set({ lines: [], removed: null }),
      setOpen: (open) => set({ open }),
    }),
    {
      name: 'impeto-carrinho',
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
)

export interface ResolvedLine extends CartLine {
  name: string
  flavor: string
  size: string
  unit: number
  total: number
}

export function resolveLines(lines: CartLine[]): ResolvedLine[] {
  return lines.flatMap((l) => {
    const p = productBySlug(l.slug)
    const size = p?.sizes.find((s) => s.id === l.sizeId)
    const flavor = p?.flavors.find((f) => f.id === l.flavorId)
    if (!p || !size || !flavor) return []
    return [{ ...l, name: p.name, flavor: flavor.name, size: size.label, unit: size.price, total: size.price * l.qty }]
  })
}

export const countOf = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0)
