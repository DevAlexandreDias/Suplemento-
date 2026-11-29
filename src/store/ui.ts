import { create } from 'zustand'

const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

interface UIState {
  /** Preferência do sistema */
  reducedMotion: boolean
  /** Usuário pausou os movimentos automáticos */
  paused: boolean
  togglePaused: () => void
  toast: { id: number; text: string; action?: { label: string; run: () => void } } | null
  showToast: (text: string, action?: { label: string; run: () => void }) => void
  hideToast: () => void
}

let toastId = 0

export const useUI = create<UIState>((set) => ({
  reducedMotion: mq?.matches ?? false,
  paused: false,
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  toast: null,
  showToast: (text, action) => set({ toast: { id: ++toastId, text, action } }),
  hideToast: () => set({ toast: null }),
}))

mq?.addEventListener('change', (e) => useUI.setState({ reducedMotion: e.matches }))

/** Movimento automático permitido? */
export const useAutoMotion = () => useUI((s) => !s.reducedMotion && !s.paused)
