import { useEffect } from 'react'

/** Sets the browser tab title to "<page> · Techno Terminal" (#88). */
export function useDocumentTitle(page: string | undefined) {
  useEffect(() => {
    document.title = page ? `${page} · Techno Terminal` : 'Techno Terminal'
  }, [page])
}
