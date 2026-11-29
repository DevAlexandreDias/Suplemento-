import type { StateStorage } from 'zustand/middleware'

/** localStorage pode falhar (modo privado, iframe). Nunca derruba a página. */
export const safeStorage: StateStorage = {
  getItem: (k) => { try { return localStorage.getItem(k) } catch { return null } },
  setItem: (k, v) => { try { localStorage.setItem(k, v) } catch { /* ignora */ } },
  removeItem: (k) => { try { localStorage.removeItem(k) } catch { /* ignora */ } },
}
