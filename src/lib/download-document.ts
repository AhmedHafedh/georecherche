import { isSafeHttpUrl } from '@/lib/security'

/**
 * Ask the server for a download link and open it.
 * A refusal by the server (session, suspended account, quota, missing file) is final:
 * callers show the returned message and must not fall back to a direct file URL.
 */
export async function downloadDocument(
  documentId: string,
  locale = 'fr'
): Promise<{ success: true } | { success: false; error: string }> {
  const isAr = locale === 'ar'
  try {
    const res = await fetch(`/api/download/${encodeURIComponent(documentId)}`, { cache: 'no-store' })
    const data = await res.json().catch(() => ({}))

    if (!res.ok || !data.success || !isSafeHttpUrl(data.downloadUrl)) {
      return { success: false, error: getRefusalMessage(res.status, isAr) }
    }

    const link = window.document.createElement('a')
    link.href = data.downloadUrl
    link.rel = 'noopener noreferrer'
    // Signed Storage links are sent as attachments, so they never replace the current page
    const url = new URL(data.downloadUrl)
    const isAttachment =
      url.pathname.includes('/storage/v1/object/sign/') && url.searchParams.has('download')
    if (!isAttachment) link.target = '_blank'
    window.document.body.appendChild(link)
    link.click()
    link.remove()
    return { success: true }
  } catch {
    return {
      success: false,
      error: isAr ? 'تعذر الاتصال بالخادم. تحقق من الإنترنت.' : 'Connexion au serveur impossible. Vérifiez votre accès Internet.',
    }
  }
}

function getRefusalMessage(status: number, isAr: boolean): string {
  switch (status) {
    case 401:
      return isAr ? 'انتهت الجلسة. يرجى تسجيل الدخول من جديد.' : 'Votre session a expiré. Reconnectez-vous pour télécharger.'
    case 403:
      return isAr ? 'حسابك موقوف ولا يسمح بالتحميل.' : 'Votre compte est suspendu : le téléchargement est bloqué.'
    case 429:
      return isAr ? 'طلبات تحميل كثيرة. أعد المحاولة بعد بضع دقائق.' : 'Trop de téléchargements d’affilée. Réessayez dans quelques minutes.'
    default:
      return isAr ? 'هذا الملف غير متاح حالياً.' : 'Ce fichier est indisponible pour le moment.'
  }
}
