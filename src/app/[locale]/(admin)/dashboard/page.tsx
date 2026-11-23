'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import {
  Users,
  Files,
  FolderTree,
  Download,
  TrendingUp,
  ArrowUpRight,
  Clock,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Eye,
  Search,
  Megaphone,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ADMIN_DATA_CHANGED_EVENT,
  AdminStats,
  EMPTY_ADMIN_STATS,
  GrowthStat,
} from '@/lib/admin-data'

const DashboardCharts = dynamic(
  () => import('@/components/admin/DashboardCharts').then((m) => m.DashboardCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-96 rounded-xl border border-slate-800 bg-slate-900/50 animate-pulse" />
        <div className="h-96 rounded-xl border border-slate-800 bg-slate-900/50 animate-pulse" />
      </div>
    ),
  }
)

function formatGrowthLabel(growth: GrowthStat, fallbackLabel: string): string {
  if (growth.percentChange !== null) {
    const sign = growth.percentChange > 0 ? '+' : ''
    return `${sign}${growth.percentChange}% vs 30j préc.`
  }
  if (growth.currentPeriod > 0) {
    return `+${growth.currentPeriod} sur 30j`
  }
  return fallbackLabel
}

export default function AdminDashboardPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const isAr = locale === 'ar'

  const [stats, setStats] = useState<AdminStats>(EMPTY_ADMIN_STATS)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchStats = useCallback(async (options?: { silent?: boolean }) => {
    if (options?.silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setErrorMessage(null)

    try {
      const res = await fetch('/api/admin/stats', { cache: 'no-store' })
      const json = await res.json().catch(() => ({}))

      if (!res.ok || !json.success || !json.data) {
        const msg =
          json.error || 'Impossible de charger les statistiques réelles depuis la base de données.'
        setErrorMessage(msg)
        toast.error(msg)
        return
      }

      setStats(json.data as AdminStats)
    } catch {
      const msg = 'Erreur réseau lors du chargement des statistiques.'
      setErrorMessage(msg)
      toast.error(msg)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
    const onDataChanged = () => {
      fetchStats({ silent: true })
    }
    window.addEventListener(ADMIN_DATA_CHANGED_EVENT, onDataChanged)
    return () => window.removeEventListener(ADMIN_DATA_CHANGED_EVENT, onDataChanged)
  }, [fetchStats])

  const statCards = [
    {
      title: isAr ? 'إجمالي المستخدمين' : 'Utilisateurs inscrits',
      value: isLoading ? '—' : stats.totalUsers.toLocaleString('fr-FR'),
      sub: isLoading
        ? ''
        : `${stats.totalStudents} étudiant(s) • ${stats.totalAdmins} admin(s)`,
      change: formatGrowthLabel(stats.growth.students, `${stats.activeUsers} actif(s)`),
      icon: Users,
      color: 'from-sky-500/20 to-sky-600/5',
      textColor: 'text-sky-400',
      borderColor: 'border-sky-500/30',
    },
    {
      title: isAr ? 'إجمالي الموارد والوثائق' : 'Total Documents',
      value: isLoading ? '—' : stats.totalDocuments.toLocaleString('fr-FR'),
      sub: isLoading
        ? ''
        : `${stats.publishedDocuments} publié(s) • ${stats.draftDocuments} brouillon(s)`,
      change: formatGrowthLabel(stats.growth.documents, 'Ressources actives'),
      icon: Files,
      color: 'from-emerald-500/20 to-emerald-600/5',
      textColor: 'text-emerald-400',
      borderColor: 'border-emerald-500/30',
    },
    {
      title: isAr ? 'التصنيفات العلمية' : 'Catégories actives',
      value: isLoading ? '—' : stats.totalCategories.toLocaleString('fr-FR'),
      sub: isLoading ? '' : `${stats.totalAllCategories} au total en base`,
      change: `${stats.documentsByCategory.length} rubrique(s) principale(s)`,
      icon: FolderTree,
      color: 'from-amber-500/20 to-amber-600/5',
      textColor: 'text-amber-400',
      borderColor: 'border-amber-500/30',
    },
    {
      title: isAr ? 'إجمالي التحميلات' : 'Téléchargements',
      value: isLoading ? '—' : stats.totalDownloads.toLocaleString('fr-FR'),
      sub: isLoading ? '' : `${stats.totalViews.toLocaleString('fr-FR')} consultation(s)`,
      change: formatGrowthLabel(stats.growth.downloads, 'Compteur réel en base'),
      icon: Download,
      color: 'from-purple-500/20 to-purple-600/5',
      textColor: 'text-purple-400',
      borderColor: 'border-purple-500/30',
    },
  ]

  const secondaryMetrics = [
    {
      label: isAr ? 'مشاهدات الوثائق' : 'Consultations totales',
      value: isLoading ? '—' : stats.totalViews.toLocaleString('fr-FR'),
      icon: Eye,
      color: 'text-sky-400',
    },
    {
      label: isAr ? 'عمليات البحث' : 'Recherches enregistrées',
      value: isLoading ? '—' : stats.totalSearches.toLocaleString('fr-FR'),
      icon: Search,
      color: 'text-emerald-400',
    },
    {
      label: isAr ? 'الإعلانات النشطة' : 'Annonces actives',
      value: isLoading ? '—' : `${stats.totalActiveAnnouncements} / ${stats.totalAnnouncements}`,
      icon: Megaphone,
      color: 'text-amber-400',
    },
    {
      label: isAr ? 'سلة المحذوفات' : 'Documents en corbeille',
      value: isLoading ? '—' : stats.trashCount.toLocaleString('fr-FR'),
      icon: Trash2,
      color: 'text-red-400',
    },
  ]

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'upload_document':
      case 'create_document':
        return (
          <Badge className="bg-emerald-950/80 text-emerald-400 border-emerald-800 text-[10px]">
            Ajout document
          </Badge>
        )
      case 'create_category':
        return (
          <Badge className="bg-sky-950/80 text-sky-400 border-sky-800 text-[10px]">
            Catégorie créée
          </Badge>
        )
      case 'update_category':
        return (
          <Badge className="bg-indigo-950/80 text-indigo-400 border-indigo-800 text-[10px]">
            Catégorie modifiée
          </Badge>
        )
      case 'delete_category':
        return (
          <Badge className="bg-red-950/80 text-red-400 border-red-800 text-[10px]">
            Catégorie supprimée
          </Badge>
        )
      case 'soft_delete_document':
        return (
          <Badge className="bg-amber-950/80 text-amber-400 border-amber-800 text-[10px]">
            Corbeille
          </Badge>
        )
      case 'suspend_user':
        return (
          <Badge className="bg-red-950/80 text-red-400 border-red-800 text-[10px]">
            Suspension
          </Badge>
        )
      case 'activate_user':
        return (
          <Badge className="bg-emerald-950/80 text-emerald-400 border-emerald-800 text-[10px]">
            Réactivation
          </Badge>
        )
      case 'update_user_role':
        return (
          <Badge className="bg-purple-950/80 text-purple-400 border-purple-800 text-[10px]">
            Rôle modifié
          </Badge>
        )
      case 'create_announcement':
        return (
          <Badge className="bg-violet-950/80 text-violet-400 border-violet-800 text-[10px]">
            Annonce
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-slate-300 border-slate-700 text-[10px]">
            {action}
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900/90 to-sky-950/30 p-6 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
              {isAr ? 'لوحة تحكم GeoRecherche' : 'Tableau de bord GeoRecherche'}
            </h2>
            <Sparkles className="h-5 w-5 text-amber-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-slate-400">
            {isAr
              ? 'إحصائيات حقيقية ومباشرة من قاعدة البيانات المركزية لجامعة نواكشوط'
              : 'Indicateurs calculés en temps réel depuis la base de données centralisée Supabase.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchStats({ silent: true })}
            disabled={isRefreshing || isLoading}
            className="border-slate-700 bg-slate-800 text-xs font-medium text-slate-100 hover:bg-slate-700 hover:text-white w-full sm:w-auto"
          >
            <RefreshCw
              className={`me-2 h-3.5 w-3.5 ${isRefreshing || isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Actualiser
          </Button>
          <Button
            asChild
            size="sm"
            className="bg-sky-600 hover:bg-sky-500 text-white hover:text-white text-xs font-medium w-full sm:w-auto"
          >
            <Link href={`/${locale}/resources`}>Ajouter une ressource</Link>
          </Button>
        </div>
      </div>

      {/* Explicit DB Error State (never fallback to fake numbers) */}
      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-800/70 bg-red-950/40 px-4 py-3 text-xs text-red-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => fetchStats()}
            className="h-7 border-red-700 bg-red-900/60 text-xs text-red-100 hover:bg-red-800 hover:text-white"
          >
            Réessayer
          </Button>
        </div>
      )}

      {/* 4 Primary Real Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon
          return (
            <Card
              key={idx}
              className={`border bg-gradient-to-b ${stat.color} ${stat.borderColor} bg-slate-900/80 shadow-md backdrop-blur-sm`}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-lg bg-slate-950/50 ${stat.textColor}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{stat.value}</div>
                {stat.sub && <p className="text-[11px] text-slate-400 mt-0.5">{stat.sub}</p>}
                <div className="mt-1.5 flex items-center text-xs text-slate-400">
                  <TrendingUp className="me-1 h-3 w-3 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="text-emerald-400 font-medium truncate">{stat.change}</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* 4 Secondary Real Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {secondaryMetrics.map((item, idx) => {
          const Icon = item.icon
          return (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3"
            >
              <div className={`p-2 rounded-lg bg-slate-950 border border-slate-800 ${item.color}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400 truncate">{item.label}</p>
                <p className="text-base font-bold text-slate-100">{item.value}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Recharts Analytics Charts (100% real data) */}
      <DashboardCharts stats={stats} isLoading={isLoading} />

      {/* Two Column Grid: Popular Documents & Recent Users */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Popular Documents Table (2 cols) */}
        <Card className="lg:col-span-2 border-slate-800 bg-slate-900/70">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold text-slate-100">
                Documents les Plus Populaires
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Classement réel issu de la table documents
              </CardDescription>
            </div>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-xs text-sky-400 hover:bg-slate-800 hover:text-sky-300"
            >
              <Link href={`/${locale}/resources`}>
                Voir tout <ArrowUpRight className="ms-1 h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px] border-y border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold text-start">Titre du document</th>
                    <th className="py-2.5 px-3 font-semibold text-start">Catégorie</th>
                    <th className="py-2.5 px-3 font-semibold text-start">Source</th>
                    <th className="py-2.5 px-3 font-semibold text-end">Téléchargements</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {stats.popularDocuments.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        {isLoading ? 'Chargement...' : 'Aucun document enregistré pour le moment.'}
                      </td>
                    </tr>
                  ) : (
                    stats.popularDocuments.map((doc, idx) => (
                      <tr key={doc.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300 shrink-0">
                              {idx + 1}
                            </span>
                            <span className="font-medium text-slate-200 line-clamp-1 max-w-[260px]">
                              {doc.title}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-300">{doc.category_name || '—'}</td>
                        <td className="py-3 px-3">
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              doc.source === 'gdrive'
                                ? 'border-emerald-800 text-emerald-400 bg-emerald-950/30'
                                : doc.source === 'local'
                                ? 'border-sky-800 text-sky-400 bg-sky-950/30'
                                : 'border-amber-800 text-amber-400 bg-amber-950/30'
                            }`}
                          >
                            {doc.source === 'gdrive'
                              ? 'Drive'
                              : doc.source === 'local'
                              ? 'Local'
                              : 'Externe'}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-end font-semibold text-sky-400">
                          {doc.download_count.toLocaleString('fr-FR')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Recent Registrations (1 col) */}
        <Card className="border-slate-800 bg-slate-900/70">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold text-slate-100">
                Derniers Inscrits
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Comptes enregistrés dans Supabase
              </CardDescription>
            </div>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-xs text-sky-400 hover:bg-slate-800 hover:text-sky-300"
            >
              <Link href={`/${locale}/users`}>Gérer</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.recentUsers.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                {isLoading ? 'Chargement...' : 'Aucun utilisateur inscrit pour le moment.'}
              </p>
            ) : (
              stats.recentUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800/80 bg-slate-950/40"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-900/40 border border-sky-800 text-xs font-bold text-sky-300 shrink-0">
                      {user.full_name?.substring(0, 2).toUpperCase() ||
                        user.email.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-200">
                        {user.full_name || user.email}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {user.field_of_study || user.university || user.email}
                      </p>
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={`text-[10px] shrink-0 ${
                      user.is_active
                        ? 'border-emerald-800 text-emerald-400 bg-emerald-950/30'
                        : 'border-red-800 text-red-400 bg-red-950/30'
                    }`}
                  >
                    {user.is_active ? 'Actif' : 'Suspendu'}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed Section */}
      <Card className="border-slate-800 bg-slate-900/70">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold text-slate-100">
              Journal d&apos;Activité Récente
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              10 dernières opérations enregistrées dans activity_logs
            </CardDescription>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-xs text-sky-400 hover:bg-slate-800 hover:text-sky-300"
          >
            <Link href={`/${locale}/logs`}>
              Historique complet <ArrowUpRight className="ms-1 h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {stats.recentActivity.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              {isLoading ? 'Chargement...' : 'Aucune activité enregistrée pour le moment.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {stats.recentActivity.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0">{getActionBadge(log.action)}</div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-200">
                        {log.metadata && typeof log.metadata === 'object' && 'title' in log.metadata ? (
                          <>
                            Ressource :{' '}
                            <span className="font-semibold text-white">
                              {String((log.metadata as { title?: unknown }).title || '')}
                            </span>
                          </>
                        ) : (
                          `Action sur ${log.resource_type || 'système'}`
                        )}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {log.ip_address ? `IP: ${log.ip_address} • ` : ''}
                        {log.user_name || log.user_email || 'Système'}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center text-[11px] text-slate-400 flex-shrink-0"
                    suppressHydrationWarning
                  >
                    <Clock className="me-1 h-3 w-3 text-slate-500" aria-hidden="true" />
                    {new Date(log.created_at).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
