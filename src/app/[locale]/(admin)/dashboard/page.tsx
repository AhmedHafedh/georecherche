'use client'

import React, { useState } from 'react'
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
  Eye,
  Clock,
  Sparkles,
  ShieldCheck,
  FileText,
  FileType,
  UserCheck,
  RefreshCw,
  ExternalLink
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { adminStore, AdminStats } from '@/lib/admin-data'
import { formatBytes } from '@/lib/utils'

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

export default function AdminDashboardPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [stats, setStats] = useState<AdminStats>(() => adminStore.getStats())
  const [isRefreshing, setIsRefreshing] = useState(false)

  const refreshData = () => {
    setIsRefreshing(true)
    setStats(adminStore.getStats())
    requestAnimationFrame(() => setIsRefreshing(false))
  }

  const statCards = [
    {
      title: locale === 'ar' ? 'إجمالي الطلاب' : 'Total Étudiants',
      value: stats.totalStudents.toLocaleString(),
      change: '+14% ce mois',
      icon: Users,
      color: 'from-sky-500/20 to-sky-600/5',
      textColor: 'text-sky-400',
      borderColor: 'border-sky-500/30',
    },
    {
      title: locale === 'ar' ? 'إجمالي الموارد والوثائق' : 'Total Documents',
      value: stats.totalDocuments.toLocaleString(),
      change: '+8 nouveaux',
      icon: Files,
      color: 'from-emerald-500/20 to-emerald-600/5',
      textColor: 'text-emerald-400',
      borderColor: 'border-emerald-500/30',
    },
    {
      title: locale === 'ar' ? 'التصنيفات العلمية' : 'Total Catégories',
      value: stats.totalCategories.toString(),
      change: '13 spécialités',
      icon: FolderTree,
      color: 'from-amber-500/20 to-amber-600/5',
      textColor: 'text-amber-400',
      borderColor: 'border-amber-500/30',
    },
    {
      title: locale === 'ar' ? 'إجمالي التحميلات' : 'Total Téléchargements',
      value: stats.totalDownloads.toLocaleString(),
      change: '+28% ce semestre',
      icon: Download,
      color: 'from-purple-500/20 to-purple-600/5',
      textColor: 'text-purple-400',
      borderColor: 'border-purple-500/30',
    },
  ]

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'upload_document':
        return <Badge className="bg-emerald-950/80 text-emerald-400 border-emerald-800 text-[10px]">Téléversement</Badge>
      case 'admin_login':
        return <Badge className="bg-sky-950/80 text-sky-400 border-sky-800 text-[10px]">Connexion Admin</Badge>
      case 'download_document':
        return <Badge className="bg-indigo-950/80 text-indigo-400 border-indigo-800 text-[10px]">Téléchargement</Badge>
      case 'soft_delete_document':
        return <Badge className="bg-amber-950/80 text-amber-400 border-amber-800 text-[10px]">Corbeille</Badge>
      case 'suspend_user':
        return <Badge className="bg-red-950/80 text-red-400 border-red-800 text-[10px]">Suspension</Badge>
      case 'create_announcement':
        return <Badge className="bg-violet-950/80 text-violet-400 border-violet-800 text-[10px]">Annonce</Badge>
      default:
        return <Badge variant="outline" className="text-slate-400 text-[10px]">{action}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900/90 to-sky-950/30 p-6 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
              {locale === 'ar' ? 'مرحباً، أستاذ محمد ولد الشيخ' : 'Bonjour, Prof. Mohamed Ould Cheikh'}
            </h2>
            <Sparkles className="h-5 w-5 text-amber-400" />
          </div>
          <p className="text-sm text-slate-400">
            {locale === 'ar'
              ? 'نظرة عامة على نشاط المنصة وموارد علوم الأرض بجامعة نواكشوط'
              : 'Supervision de la plateforme universitaire et des ressources géoscientifiques.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshData}
            disabled={isRefreshing}
            className="border-slate-700 bg-slate-800 text-xs text-slate-300 hover:text-white w-full sm:w-auto"
          >
            <RefreshCw className={`me-2 h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
          <Button asChild size="sm" className="bg-sky-600 hover:bg-sky-500 text-white text-xs w-full sm:w-auto">
            <Link href={`/${locale}/resources`}>Ajouter une ressource</Link>
          </Button>
        </div>
      </div>

      {/* 4 Stat Cards */}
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
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{stat.value}</div>
                <div className="mt-1 flex items-center text-xs text-slate-400">
                  <TrendingUp className="me-1 h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-400 font-medium">{stat.change}</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Recharts Analytics Charts (dynamically loaded) */}
      <DashboardCharts stats={stats} />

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
                Top des ressources les plus téléchargées par les étudiants
              </CardDescription>
            </div>
            <Link href={`/${locale}/resources`}>
              <Button variant="ghost" size="sm" className="text-xs text-sky-400 hover:text-sky-300">
                Voir tout <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px] border-y border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Titre du document</th>
                    <th className="py-2.5 px-3 font-semibold">Format</th>
                    <th className="py-2.5 px-3 font-semibold">Source</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Téléchargements</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {stats.popularDocuments.map((doc, idx) => (
                    <tr key={doc.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-slate-200 line-clamp-1 max-w-[280px]">
                            {doc.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant="outline" className="text-[10px] uppercase border-slate-700 text-slate-300">
                          {doc.file_type?.includes('pdf')
                            ? 'PDF'
                            : doc.file_type?.includes('presentation')
                            ? 'PPTX'
                            : 'Fichier'}
                        </Badge>
                      </td>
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
                      <td className="py-3 px-3 text-right font-semibold text-sky-400">
                        {doc.download_count}
                      </td>
                    </tr>
                  ))}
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
                Étudiants récents sur la plateforme
              </CardDescription>
            </div>
            <Link href={`/${locale}/users`}>
              <Button variant="ghost" size="sm" className="text-xs text-sky-400 hover:text-sky-300">
                Gérer
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.recentUsers.map(user => (
              <div
                key={user.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800/80 bg-slate-950/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-900/40 border border-sky-800 text-xs font-bold text-sky-300">
                    {user.full_name?.substring(0, 2).toUpperCase() || 'ET'}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-200">
                      {user.full_name || user.email}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {user.field_of_study || user.university || 'Étudiant'}
                    </p>
                  </div>
                </div>

                <Badge
                  variant="outline"
                  className={`text-[10px] ${
                    user.is_active
                      ? 'border-emerald-800 text-emerald-400 bg-emerald-950/30'
                      : 'border-red-800 text-red-400 bg-red-950/30'
                  }`}
                >
                  {user.is_active ? 'Actif' : 'Suspendu'}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed Section */}
      <Card className="border-slate-800 bg-slate-900/70">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold text-slate-100">
              Journal d'Activité Récente
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              10 dernières actions enregistrées sur la console
            </CardDescription>
          </div>
          <Link href={`/${locale}/logs`}>
            <Button variant="ghost" size="sm" className="text-xs text-sky-400 hover:text-sky-300">
              Historique complet <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="divide-y divide-slate-800/80">
            {stats.recentActivity.map(log => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex-shrink-0">{getActionBadge(log.action)}</div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-200">
                      {log.metadata && typeof log.metadata === 'object' && 'title' in log.metadata ? (
                        <>
                          Ressource : <span className="font-semibold text-white">{(log.metadata as { title: string }).title}</span>
                        </>
                      ) : (
                        `Action sur ${log.resource_type || 'système'}`
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      IP: {log.ip_address} • {log.user_id === 'usr-admin-1' ? 'Administrateur' : 'Utilisateur'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center text-[11px] text-slate-400 flex-shrink-0">
                  <Clock className="mr-1 h-3 w-3 text-slate-500" />
                  {new Date(log.created_at).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
