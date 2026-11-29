/** Remove acentos e caixa: "Pré-treino" -> "pre-treino" */
export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Distância de edição limitada, para tolerar um erro de digitação. */
function within1(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0, j = 0, edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++edits > 1) return false
    if (a.length > b.length) i++
    else if (b.length > a.length) j++
    else { i++; j++ }
  }
  return edits + (a.length - i) + (b.length - j) <= 1
}

/** Cada termo da busca precisa aparecer (ou quase) em algum lugar do texto. */
export function matches(haystack: string, query: string) {
  const text = normalize(haystack)
  const words = text.split(/[^a-z0-9]+/).filter(Boolean)
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => text.includes(term) || (term.length >= 4 && words.some((w) => within1(w.slice(0, term.length + 1), term) || within1(w, term))))
}
