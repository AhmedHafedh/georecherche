'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Heart, Search, BookOpen, RefreshCw, AlertCircle } from 'lucide-react'
import { useFavorites } from '@/hooks/useFavorites'
import { DocumentCard } from '@/components/documents/DocumentCard'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export default function StudentFavoritesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'
  const { favorites, isLoading, error, refetch, toggleFavorite } = useFavorites()
  const [searchTerm, setSearchTerm] = React.useState('')

  const filteredFavorites = React.useMemo(() => {
    return favorites.filter((fav) => {
      const doc = fav.document
      if (!doc) return false
      if (!searchTerm.trim()) return true
      const term = searchTerm.toLowerCase()
      return (
        doc.title?.toLowerCase().includes(term) ||
        doc.title_ar?.toLowerCase().includes(term) ||
        doc.category?.name_fr?.toLowerCase().includes(term) ||
        doc.category?.name_ar?.toLowerCase().includes(term)
      )
    })
  }, [favorites, searchTerm])

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight flex items-center gap-3">
            <Heart className="w-7 h-7 text-rose-500 fill-rose-500" aria-hidden="true" />
            {isAr ? 'مفضلاتي' : 'Mes Favoris'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAr
              ? 'مواردك العلمية ودروسك المحفوظة للوصول السريع'
              : 'Vos ressources scientifiques et cours enregistrés pour un accès rapide'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              aria-hidden="true"
            />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label={isAr ? 'تصفية المفضلة' : 'Filtrer mes favoris'}
              placeholder={isAr ? 'تصفية المفضلة...' : 'Filtrer mes favoris...'}
              className="ps-9 text-sm"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            className="h-9 w-9 shrink-0"
            aria-label={isAr ? 'تحديث القائمة' : 'Actualiser'}
            title={isAr ? 'تحديث' : 'Actualiser'}
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" aria-hidden="true" />
          <p className="text-sm">
            {isAr ? 'جاري تحميل مكتبتك...' : 'Chargement de votre bibliothèque...'}
          </p>
        </div>
      ) : error ? (
        <div className="bg-card border border-destructive/40 rounded-2xl p-10 text-center max-w-lg mx-auto space-y-4">
          <div className="w-14 h-14 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive mx-auto">
            <AlertCircle className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {isAr ? 'تعذر تحميل المفضلة' : 'Impossible de charger vos favoris'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isAr
              ? 'حدث خطأ أثناء الاتصال بالخادم. يرجى إعادة المحاولة.'
              : 'Une erreur est survenue lors de la récupération de vos favoris. Veuillez réessayer.'}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>{isAr ? 'إعادة المحاولة' : 'Réessayer'}</span>
          </Button>
        </div>
      ) : filteredFavorites.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl p-10 sm:p-12 text-center max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 mx-auto mb-4">
            <Heart className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-2">
            {searchTerm
              ? isAr
                ? 'لا توجد عناصر مطابقة للبحث'
                : 'Aucun favori ne correspond à votre recherche'
              : isAr
              ? 'ليس لديك مفضلات بعد'
              : 'Vous n’avez pas encore de favoris'}
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            {searchTerm
              ? isAr
                ? 'جرب كلمة مفتاحية أخرى أو أعد ضبط البحث.'
                : 'Essayez avec un autre mot-clé ou réinitialisez le filtre.'
              : isAr
              ? 'استكشف الكتب والتكوينات والخرائط الجيولوجية ثم انقر على رمز القلب لحفظها هنا.'
              : 'Explorez les livres, formations et cartes géologiques puis cliquez sur le cœur pour les retrouver ici.'}
          </p>
          <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-medium">
            <Link href={isAr ? '/ar' : '/'}>
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>{isAr ? 'تصفح الفهرس' : 'Explorer le catalogue'}</span>
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFavorites.map((fav) => (
            <DocumentCard
              key={fav.id}
              locale={locale}
              isLoggedIn={true}
              onFavoriteToggle={async (docId) => {
                return await toggleFavorite(docId)
              }}
              document={{
                ...fav.document,
                category_name: isAr
                  ? fav.document.category?.name_ar || fav.document.category?.name_fr
                  : fav.document.category?.name_fr,
                is_favorited: true,
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
