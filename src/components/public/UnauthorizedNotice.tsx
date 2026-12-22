'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'

/** Explains why the middleware sent a reader back to the home page */
export function UnauthorizedNotice({ isAr }: { isAr: boolean }) {
  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('error') !== 'unauthorized') return
    toast.error(
      isAr
        ? 'غير مصرح لك بالوصول إلى لوحة الإدارة.'
        : "Accès non autorisé : vous n'avez pas les permissions requises pour cette section."
    )
    url.searchParams.delete('error')
    window.history.replaceState(null, '', url)
  }, [isAr])

  return null
}
