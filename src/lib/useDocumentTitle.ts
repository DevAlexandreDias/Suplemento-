import { useEffect } from 'react'

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Ímpeto (demo)` : 'Ímpeto Nutrição Esportiva (demo)'
  }, [title])
}
