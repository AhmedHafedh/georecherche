'use client'

import React, { useState, useEffect } from 'react'
import {
  ScrollText,
  Search,
  Download,
  Clock,
  Shield,
  UploadCloud,
  Trash2,
  LogIn,
  Edit,
  Megaphone,
  RefreshCw,
  FolderSync,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { adminStore } from '@/lib/admin-data'
import { ActivityLog } from '@/types/database'

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>(() => adminStore.getLogs())
  const [mounted, setMounted] = useState(false)

  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')

  const [page, setPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    setMounted(true)
  }, [])

  const refreshLogs = () => {
    setLogs(adminStore.getLogs())
    toast.success('Journal des logs actualisé')
  }

  const handleExportCSV = () => {
    const headers = ['Date', 'Utilisateur', 'Action', 'Ressource', 'IP', 'Metadata']
    const rows = logs.map((l) => [
      l.created_at,
      l.user_id || 'Anonyme',
      l.action,
      l.resource_type || '',
      l.ip_address || '',
      JSON.stringify(l.metadata || {}).replace(/"/g, '""'),
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `GeoRecherche_Logs_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success('Journal exporté au format CSV')
  }

  const filteredLogs = logs.filter((log) => {
    const q = search.toLowerCase()
    const matchesSearch =
      search === '' ||
      log.action.toLowerCase().includes(q) ||
      (log.resource_type && log.resource_type.toLowerCase().includes(q)) ||
      (log.ip_address && log.ip_address.includes(q))

    if (!matchesSearch) return false
    if (actionFilter !== 'all' && log.action !== actionFilter) return false
    return true
  })

  const totalPages = Math.ceil(filteredLogs.length / pageSize) || 1
  const paginatedLogs = filteredLogs.slice((page - 1) * pageSize, page * pageSize)

  const getActionDetails = (action: string) => {
    switch (action) {
      case 'upload_document':
        return {
          label: 'Téléversement',
          icon: UploadCloud,
          badge: 'bg-emerald-950 text-emerald-400 border-emerald-800',
        }
      case 'soft_delete_document':
        return {
          label: 'Corbeille',
          icon: Trash2,
          badge: 'bg-amber-950 text-amber-400 border-amber-800',
        }
      case 'restore_document':
        return {
          label: 'Restauration',
          icon: FolderSync,
          badge: 'bg-sky-950 text-sky-400 border-sky-800',
        }
      case 'admin_login':
        return {
          label: 'Connexion Admin',
          icon: LogIn,
          badge: 'bg-indigo-950 text-indigo-400 border-indigo-800',
        }
      case 'update_document':
        return {
          label: 'Modification',
          icon: Edit,
          badge: 'bg-slate-900 text-slate-300 border-slate-700',
        }
      case 'create_announcement':
        return {
          label: 'Nouvelle annonce',
          icon: Megaphone,
          badge: 'bg-violet-950 text-violet-400 border-violet-800',
        }
      case 'suspend_user':
        return {
          label: 'Suspension',
          icon: Shield,
          badge: 'bg-red-950 text-red-400 border-red-800',
        }
      default:
        return {
          label: action,
          icon: ScrollText,
          badge: 'bg-slate-900 text-slate-400 border-slate-700',
        }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Journal d&apos;Activité & Audit de Sécurité</h2>
          <p className="text-xs text-slate-400">
            Traçabilité des opérations d&apos;administration, téléversements, modifications et accès.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshLogs}
            className="flex-1 sm:flex-none border-slate-700 bg-slate-900 text-xs text-slate-200 hover:bg-slate-800 hover:text-white min-h-[36px]"
          >
            <RefreshCw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Actualiser
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleExportCSV}
            className="flex-1 sm:flex-none bg-sky-600 hover:bg-sky-500 text-white text-xs min-h-[36px]"
          >
            <Download className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Exporter en CSV
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search
              className="absolute start-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Rechercher dans le journal"
              placeholder="Rechercher par action, ressource, IP..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 ps-10 pe-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <select
              aria-label="Filtrer par type d'action"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Toutes les actions</option>
              <option value="upload_document">Téléversements de documents</option>
              <option value="soft_delete_document">Mises en corbeille</option>
              <option value="restore_document">Restaurations</option>
              <option value="admin_login">Connexions administratives</option>
              <option value="update_document">Modifications de ressources</option>
              <option value="create_announcement">Création d&apos;annonces</option>
              <option value="suspend_user">Suspension d&apos;utilisateurs</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold text-start">Date & Heure</th>
                <th className="py-3 px-3 font-semibold text-start">Action</th>
                <th className="py-3 px-3 font-semibold text-start">Utilisateur</th>
                <th className="py-3 px-4 font-semibold text-start">Détails / Métadonnées</th>
                <th className="py-3 px-3 font-semibold text-start">Adresse IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Aucun événement enregistré pour ces filtres.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const actionMeta = getActionDetails(log.action)
                  const Icon = actionMeta.icon

                  return (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap" suppressHydrationWarning>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span>
                            {mounted ? new Date(log.created_at).toLocaleString('fr-FR') : log.created_at.slice(0, 10)}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <Badge className={`text-[10px] gap-1 font-medium ${actionMeta.badge}`}>
                          <Icon className="h-3 w-3" aria-hidden="true" /> {actionMeta.label}
                        </Badge>
                      </td>

                      <td className="py-3 px-3 font-medium text-slate-200 whitespace-nowrap">
                        {log.user_id === 'usr-admin-1' ? (
                          <span className="text-sky-400 font-semibold">
                            Prof. M. Ould Cheikh (Admin)
                          </span>
                        ) : (
                          <span>{log.user_id || 'Système'}</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-300">
                        {log.metadata && typeof log.metadata === 'object' ? (
                          <div className="space-y-0.5">
                            {'title' in log.metadata && (
                              <p className="font-medium text-slate-100">
                                {(log.metadata as { title: string }).title}
                              </p>
                            )}
                            {'reason' in log.metadata && (
                              <p className="text-[11px] text-amber-400">
                                Raison : {(log.metadata as { reason: string }).reason}
                              </p>
                            )}
                            {'source' in log.metadata && (
                              <p className="text-[11px] text-slate-400">
                                Source : {(log.metadata as { source: string }).source}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Action système sans métadonnées</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        {log.ip_address || '—'}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-4 py-3 bg-slate-950/60">
          <div className="text-xs text-slate-400">
            Page {page} sur {totalPages} ({filteredLogs.length} logs au total)
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1}
              className="min-h-[36px] text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Précédent
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages}
              className="min-h-[36px] text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Suivant
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
