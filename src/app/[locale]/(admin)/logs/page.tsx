'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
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
  Loader2,
  AlertCircle,
  FolderTree,
  Mail,
  Cloud,
  Flag,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatBytes } from '@/lib/utils'
import { ActivityLog } from '@/types/database'

interface LogWithUser extends Omit<ActivityLog, 'user'> {
  user?: {
    id: string
    email: string
    full_name: string | null
    role: string
  } | null
}

function escapeCsvCell(raw: unknown): string {
  let str = raw === null || raw === undefined ? '' : String(raw)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<LogWithUser[]>([])
  const [totalLogs, setTotalLogs] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 20

  useEffect(() => {
    setMounted(true)
  }, [])

  // A slow answer to an earlier filter must not replace the current list
  const latestRequestRef = useRef(0)

  const fetchLogs = useCallback(
    async (options?: { silent?: boolean }) => {
      const requestId = ++latestRequestRef.current
      const isStale = () => requestId !== latestRequestRef.current
      if (options?.silent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setErrorMessage(null)

      try {
        const sp = new URLSearchParams({
          page: String(page),
          limit: String(pageSize),
        })
        if (actionFilter !== 'all') sp.set('action', actionFilter)
        if (search.trim()) sp.set('search', search.trim())

        const res = await fetch(`/api/activity-logs?${sp.toString()}`, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))
        if (isStale()) return

        if (!res.ok || !json.success) {
          const msg = json.error || 'Impossible de charger le journal des activités.'
          setErrorMessage(msg)
          toast.error(msg)
          return
        }

        setLogs(Array.isArray(json.data) ? (json.data as LogWithUser[]) : [])
        setTotalLogs(Number(json.total ?? 0))
        setTotalPages(Math.max(1, Number(json.totalPages ?? 1)))
      } catch {
        if (isStale()) return
        const msg = 'Erreur réseau lors du chargement du journal des activités.'
        setErrorMessage(msg)
        toast.error(msg)
      } finally {
        if (!isStale()) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    },
    [page, actionFilter, search]
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs()
    }, search ? 250 : 0)
    return () => clearTimeout(timer)
  }, [fetchLogs, search])

  const handleExportCSV = async () => {
    if (totalLogs === 0 && logs.length === 0) {
      toast.info('Aucun événement à exporter.')
      return
    }

    setIsExporting(true)
    try {
      const exportedLogs: LogWithUser[] = []
      const batchSize = 100
      const maxPagesToFetch = 5 // Up to 500 filtered entries

      for (let p = 1; p <= maxPagesToFetch; p++) {
        const sp = new URLSearchParams({
          page: String(p),
          limit: String(batchSize),
        })
        if (actionFilter !== 'all') sp.set('action', actionFilter)
        if (search.trim()) sp.set('search', search.trim())

        const res = await fetch(`/api/activity-logs?${sp.toString()}`, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Échec de la récupération des logs pour l'export.")
        }

        const chunk = Array.isArray(json.data) ? (json.data as LogWithUser[]) : []
        exportedLogs.push(...chunk)

        const serverPages = Number(json.pagination?.totalPages ?? json.totalPages ?? 1)
        if (p >= serverPages || chunk.length < batchSize) {
          break
        }
      }

      if (exportedLogs.length === 0) {
        toast.info('Aucun événement à exporter.')
        return
      }

      const headers = ['Date', 'Utilisateur', 'Action', 'Type de ressource', 'ID ressource', 'IP', 'Metadata']
      const rows = exportedLogs.map((l) => [
        l.created_at,
        l.user?.email || l.user_id || 'Système',
        l.action,
        l.resource_type || '',
        l.resource_id || '',
        l.ip_address || '',
        JSON.stringify(l.metadata || {}),
      ])

      const csvLines = [
        headers.map(escapeCsvCell).join(','),
        ...rows.map((row) => row.map(escapeCsvCell).join(',')),
      ]
      const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
        type: 'text/csv;charset=utf-8;',
      })
      const objectUrl = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = objectUrl
      link.download = `GeoRecherche_Logs_${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)

      toast.success(`Journal exporté au format CSV (${exportedLogs.length} entrée(s))`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de l'export CSV.")
    } finally {
      setIsExporting(false)
    }
  }

  const getActionDetails = (action: string) => {
    switch (action) {
      case 'upload_document':
      case 'create_document':
        return {
          label: 'Ajout document',
          icon: UploadCloud,
          badge: 'bg-emerald-950 text-emerald-400 border-emerald-800',
        }
      case 'upload_file':
        return {
          label: 'Téléversement fichier',
          icon: UploadCloud,
          badge: 'bg-sky-950 text-sky-400 border-sky-800',
        }
      case 'import_gdrive_files':
        return {
          label: 'Import Google Drive',
          icon: Cloud,
          badge: 'bg-emerald-950 text-emerald-300 border-emerald-800',
        }
      case 'connect_google_drive':
      case 'disconnect_google_drive':
        return {
          label: action === 'connect_google_drive' ? 'Drive connecté' : 'Drive déconnecté',
          icon: Cloud,
          badge: 'bg-cyan-950 text-cyan-300 border-cyan-800',
        }
      case 'create_category':
      case 'update_category':
      case 'delete_category':
        return {
          label:
            action === 'create_category'
              ? 'Catégorie créée'
              : action === 'update_category'
              ? 'Catégorie modifiée'
              : 'Catégorie supprimée',
          icon: FolderTree,
          badge:
            action === 'delete_category'
              ? 'bg-red-950 text-red-400 border-red-800'
              : 'bg-sky-950 text-sky-400 border-sky-800',
        }
      case 'soft_delete_document':
      case 'hard_delete_document':
      case 'empty_trash':
        return {
          label:
            action === 'empty_trash'
              ? 'Corbeille vidée'
              : action === 'hard_delete_document'
              ? 'Suppression déf.'
              : 'Corbeille',
          icon: Trash2,
          badge:
            action === 'soft_delete_document'
              ? 'bg-amber-950 text-amber-400 border-amber-800'
              : 'bg-red-950 text-red-400 border-red-800',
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
      case 'change_document_status':
        return {
          label: 'Modification doc.',
          icon: Edit,
          badge: 'bg-slate-900 text-slate-300 border-slate-700',
        }
      case 'create_announcement':
      case 'update_announcement':
      case 'delete_announcement':
        return {
          label:
            action === 'create_announcement'
              ? 'Annonce créée'
              : action === 'update_announcement'
              ? 'Annonce modifiée'
              : 'Annonce supprimée',
          icon: Megaphone,
          badge: 'bg-violet-950 text-violet-400 border-violet-800',
        }
      case 'suspend_user':
      case 'activate_user':
      case 'update_user_role':
        return {
          label:
            action === 'suspend_user'
              ? 'Suspension'
              : action === 'activate_user'
              ? 'Réactivation'
              : 'Rôle modifié',
          icon: Shield,
          badge:
            action === 'activate_user'
              ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
              : action === 'update_user_role'
              ? 'bg-purple-950 text-purple-300 border-purple-800'
              : 'bg-red-950 text-red-400 border-red-800',
        }
      case 'contact_message':
        return {
          label: 'Message contact',
          icon: Mail,
          badge: 'bg-teal-950 text-teal-300 border-teal-800',
        }
      case 'update_report':
        return {
          label: 'Signalement traité',
          icon: Flag,
          badge: 'bg-amber-950 text-amber-300 border-amber-800',
        }
      default:
        return {
          label: action,
          icon: ScrollText,
          badge: 'bg-slate-900 text-slate-400 border-slate-700',
        }
    }
  }

  const renderLogMetadata = (log: LogWithUser) => {
    const meta =
      log.metadata && typeof log.metadata === 'object' && !Array.isArray(log.metadata)
        ? (log.metadata as Record<string, unknown>)
        : null

    if (!meta || Object.keys(meta).length === 0) {
      return (
        <span className="text-slate-400">
          {log.resource_type
            ? `Ressource : ${log.resource_type}${log.resource_id ? ` (${log.resource_id.slice(0, 8)}…)` : ''}`
            : 'Action système'}
        </span>
      )
    }

    // Contact message
    if (log.action === 'contact_message') {
      return (
        <div className="space-y-0.5 max-w-md">
          <p className="font-medium text-slate-100">
            {typeof meta.subject === 'string' && meta.subject ? meta.subject : 'Message de contact'}
          </p>
          <p className="text-[11px] text-slate-400">
            {typeof meta.name === 'string' ? meta.name : 'Visiteur'}
            {typeof meta.email === 'string' ? ` (${meta.email})` : ''}
          </p>
          {typeof meta.message === 'string' && meta.message && (
            <p className="text-[11px] text-slate-400 line-clamp-2">{meta.message}</p>
          )}
        </div>
      )
    }

    // File upload
    if (log.action === 'upload_file') {
      const sizeNum = typeof meta.file_size === 'number' ? meta.file_size : Number(meta.file_size)
      return (
        <div className="space-y-0.5">
          <p className="font-medium text-slate-100">
            {typeof meta.file_name === 'string' ? meta.file_name : 'Fichier téléversé'}
          </p>
          <p className="text-[11px] text-slate-400">
            {Number.isFinite(sizeNum) && sizeNum > 0 ? formatBytes(sizeNum) : ''}
            {typeof meta.mime_type === 'string' ? ` • ${meta.mime_type}` : ''}
          </p>
        </div>
      )
    }

    // Google Drive batch import
    if (log.action === 'import_gdrive_files') {
      const imported = Number(meta.successful ?? 0)
      const total = Number(meta.total ?? imported)
      const failed = Number(meta.failed ?? 0)
      const modeLabel = meta.mode === 'copy' ? 'Copie Storage' : 'Lien externe'
      return (
        <div className="space-y-0.5">
          <p className="font-medium text-slate-100">
            {imported} / {total} fichier(s) importé(s) ({modeLabel})
          </p>
          {failed > 0 && (
            <p className="text-[11px] text-amber-400">{failed} échec(s) lors du lot</p>
          )}
        </div>
      )
    }

    // Empty trash
    if (log.action === 'empty_trash') {
      return (
        <p className="font-medium text-slate-100">
          {Number(meta.count ?? 0)} document(s) supprimé(s) définitivement
        </p>
      )
    }

    // User status / role mutations
    if (
      log.action === 'suspend_user' ||
      log.action === 'activate_user' ||
      log.action === 'update_user_role'
    ) {
      return (
        <div className="space-y-0.5">
          {typeof meta.is_active === 'boolean' && (
            <p className="text-[11px] text-slate-200">
              Statut : <span className="font-semibold">{meta.is_active ? 'Actif' : 'Suspendu'}</span>
            </p>
          )}
          {typeof meta.role === 'string' && (
            <p className="text-[11px] text-slate-200">
              Nouveau rôle : <span className="font-semibold">{meta.role}</span>
            </p>
          )}
          {log.resource_id && (
            <p className="text-[11px] text-slate-400 font-mono">ID: {log.resource_id.slice(0, 8)}…</p>
          )}
        </div>
      )
    }

    // Report moderation
    if (log.action === 'update_report') {
      return (
        <div className="space-y-0.5">
          {typeof meta.status === 'string' && (
            <p className="font-medium text-slate-100">Nouveau statut : {meta.status}</p>
          )}
          {typeof meta.resolution_note === 'string' && meta.resolution_note && (
            <p className="text-[11px] text-slate-400 line-clamp-2">{meta.resolution_note}</p>
          )}
        </div>
      )
    }

    // Standard known fields + fallback for any unrecognized payload
    const lines: React.ReactNode[] = []
    if (typeof meta.title === 'string' && meta.title) {
      lines.push(
        <p key="title" className="font-medium text-slate-100">
          {meta.title}
        </p>
      )
    }
    if (typeof meta.slug === 'string' && meta.slug) {
      lines.push(
        <p key="slug" className="text-[11px] text-slate-400 font-mono">
          slug: {meta.slug}
        </p>
      )
    }
    if (typeof meta.type === 'string' && meta.type) {
      lines.push(
        <p key="type" className="text-[11px] text-slate-400">
          Type : {meta.type}
        </p>
      )
    }
    if (typeof meta.reason === 'string' && meta.reason) {
      lines.push(
        <p key="reason" className="text-[11px] text-amber-400">
          Raison : {meta.reason}
        </p>
      )
    }
    if (Array.isArray(meta.changes) && meta.changes.length > 0) {
      lines.push(
        <p key="changes" className="text-[11px] text-slate-400">
          Champs : {(meta.changes as string[]).join(', ')}
        </p>
      )
    }
    if (typeof meta.revokedWithGoogle === 'boolean') {
      lines.push(
        <p key="revoked" className="text-[11px] text-slate-400">
          Révocation Google : {meta.revokedWithGoogle ? 'Oui' : 'Non'}
        </p>
      )
    }

    if (lines.length > 0) {
      return <div className="space-y-0.5">{lines}</div>
    }

    const fallbackEntries = Object.entries(meta).slice(0, 3)
    return (
      <div className="space-y-0.5">
        {fallbackEntries.map(([k, v]) => (
          <p key={k} className="text-[11px] text-slate-400">
            <span className="text-slate-300 font-medium">{k}</span> :{' '}
            {typeof v === 'object' ? JSON.stringify(v) : String(v)}
          </p>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Journal d&apos;Activité & Audit de Sécurité</h2>
          <p className="text-xs text-slate-400">
            Traçabilité réelle des opérations enregistrées dans la table activity_logs ({totalLogs} événement(s)).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchLogs({ silent: true })}
            disabled={isRefreshing || isLoading}
            className="flex-1 sm:flex-none border-slate-700 bg-slate-900 text-xs text-slate-200 hover:bg-slate-800 hover:text-white min-h-[36px]"
          >
            <RefreshCw
              className={`me-1.5 h-3.5 w-3.5 ${isRefreshing || isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />{' '}
            Actualiser
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleExportCSV}
            disabled={isExporting || isLoading}
            className="flex-1 sm:flex-none bg-sky-600 hover:bg-sky-500 text-white text-xs min-h-[36px]"
          >
            {isExporting ? (
              <>
                <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Export en cours...
              </>
            ) : (
              <>
                <Download className="me-1.5 h-3.5 w-3.5" aria-hidden="true" /> Exporter en CSV
              </>
            )}
          </Button>
        </div>
      </div>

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
            onClick={() => fetchLogs()}
            className="h-7 border-red-700 bg-red-900/60 text-xs text-red-100 hover:bg-red-800 hover:text-white"
          >
            Réessayer
          </Button>
        </div>
      )}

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
              <option value="upload_file">Téléversements de fichiers</option>
              <option value="create_document">Ajouts de documents</option>
              <option value="update_document">Modifications de documents</option>
              <option value="soft_delete_document">Mises en corbeille</option>
              <option value="restore_document">Restaurations de documents</option>
              <option value="hard_delete_document">Suppressions définitives</option>
              <option value="empty_trash">Vidages de corbeille</option>
              <option value="import_gdrive_files">Imports Google Drive</option>
              <option value="connect_google_drive">Connexions Google Drive</option>
              <option value="disconnect_google_drive">Déconnexions Google Drive</option>
              <option value="create_category">Créations de catégories</option>
              <option value="update_category">Modifications de catégories</option>
              <option value="delete_category">Suppressions de catégories</option>
              <option value="create_announcement">Créations d&apos;annonces</option>
              <option value="update_announcement">Modifications d&apos;annonces</option>
              <option value="delete_announcement">Suppressions d&apos;annonces</option>
              <option value="suspend_user">Suspensions d&apos;utilisateurs</option>
              <option value="activate_user">Réactivations d&apos;utilisateurs</option>
              <option value="update_user_role">Changements de rôle</option>
              <option value="update_report">Traitements de signalements</option>
              <option value="contact_message">Messages de contact</option>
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
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
                      <span>Chargement du journal depuis Supabase...</span>
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Aucun événement enregistré pour ces filtres.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const actionMeta = getActionDetails(log.action)
                  const Icon = actionMeta.icon

                  return (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap" suppressHydrationWarning>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span>
                            {mounted
                              ? new Date(log.created_at).toLocaleString('fr-FR')
                              : log.created_at.slice(0, 10)}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <Badge className={`text-[10px] gap-1 font-medium ${actionMeta.badge}`}>
                          <Icon className="h-3 w-3" aria-hidden="true" /> {actionMeta.label}
                        </Badge>
                      </td>

                      <td className="py-3 px-3 font-medium text-slate-200 whitespace-nowrap">
                        {log.user?.full_name || log.user?.email || 'Système'}
                      </td>

                      <td className="py-3 px-4 text-slate-300">
                        {renderLogMetadata(log)}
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
            Page {page} sur {totalPages} ({totalLogs} événement(s) au total)
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1 || isLoading}
              className="min-h-[36px] text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Précédent
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages || isLoading}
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
