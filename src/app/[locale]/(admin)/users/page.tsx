'use client'

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import {
  Search,
  Shield,
  UserCheck,
  UserX,
  Building,
  GraduationCap,
  Calendar,
  MoreVertical,
  Download,
  Eye,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { adminStore } from '@/lib/admin-data'
import { formatDate } from '@/lib/utils'
import { Profile } from '@/types/database'

export default function AdminUsersPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [users, setUsers] = useState<Profile[]>(() => adminStore.getUsers())

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const [selectedUser, setSelectedUser] = useState<Profile | null>(null)

  const refreshUsers = () => {
    setUsers(adminStore.getUsers())
  }

  const handleToggleStatus = (user: Profile) => {
    const updated = adminStore.toggleUserStatus(user.id)
    refreshUsers()
    if (updated?.is_active) {
      toast.success(`Compte réactivé pour ${user.full_name || user.email}`)
    } else {
      toast.warning(`Compte suspendu pour ${user.full_name || user.email}`)
    }
  }

  const handleToggleRole = (user: Profile) => {
    const updated = adminStore.toggleUserRole(user.id)
    refreshUsers()
    toast.success(
      updated?.role === 'admin'
        ? `${user.full_name || user.email} est désormais Administrateur`
        : `Droits administrateur retirés pour ${user.full_name || user.email}`
    )
  }

  const filteredUsers = users.filter((user) => {
    const q = search.toLowerCase()
    const matchesSearch =
      search === '' ||
      (user.full_name && user.full_name.toLowerCase().includes(q)) ||
      user.email.toLowerCase().includes(q) ||
      (user.university && user.university.toLowerCase().includes(q))

    if (!matchesSearch) return false
    if (roleFilter !== 'all' && user.role !== roleFilter) return false
    if (statusFilter !== 'all') {
      const isActive = statusFilter === 'active'
      if (user.is_active !== isActive) return false
    }
    return true
  })

  const totalStudents = users.filter((u) => u.role === 'student').length
  const totalAdmins = users.filter((u) => u.role === 'admin').length
  const totalActive = users.filter((u) => u.is_active).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Comptes Utilisateurs & Étudiants</h2>
          <p className="text-xs text-slate-400">
            Gestion des profils universitaires, rôles d&apos;accès et statuts de connexion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-sky-800 bg-sky-950/40 text-sky-400 text-xs py-1">
            {totalStudents} Étudiants
          </Badge>
          <Badge
            variant="outline"
            className="border-purple-800 bg-purple-950/40 text-purple-400 text-xs py-1"
          >
            {totalAdmins} Administrateurs
          </Badge>
          <Badge
            variant="outline"
            className="border-emerald-800 bg-emerald-950/40 text-emerald-400 text-xs py-1"
          >
            {totalActive} Actifs
          </Badge>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              className="absolute start-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Rechercher un utilisateur"
              placeholder="Rechercher par nom, email, université..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 ps-10 pe-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <select
              aria-label="Filtrer par rôle"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Tous les rôles</option>
              <option value="student">Étudiants uniquement</option>
              <option value="admin">Administrateurs uniquement</option>
            </select>
          </div>

          <div>
            <select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Comptes actifs</option>
              <option value="suspended">Comptes suspendus</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold text-start">Utilisateur</th>
                <th className="py-3 px-3 font-semibold text-start">Établissement</th>
                <th className="py-3 px-3 font-semibold text-start">Filière / Niveau</th>
                <th className="py-3 px-3 font-semibold text-start">Rôle</th>
                <th className="py-3 px-3 font-semibold text-start">Statut</th>
                <th className="py-3 px-3 font-semibold text-start">Date d&apos;inscription</th>
                <th className="py-3 px-3 font-semibold text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Aucun utilisateur ne correspond à vos critères de recherche.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const initials = user.full_name
                    ? user.full_name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .substring(0, 2)
                        .toUpperCase()
                    : user.email.substring(0, 2).toUpperCase()

                  return (
                    <tr key={user.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-sky-400 shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-200">
                              {user.full_name || 'Utilisateur sans nom'}
                            </p>
                            <p className="text-[11px] text-slate-400">{user.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-slate-300">
                        {user.university || 'Université de Nouakchott'}
                      </td>

                      <td className="py-3 px-3 text-slate-300">
                        {user.field_of_study || 'Sciences de la Terre'}
                        {user.year_of_study ? ` (Année ${user.year_of_study})` : ''}
                      </td>

                      <td className="py-3 px-3">
                        {user.role === 'admin' ? (
                          <Badge className="bg-purple-950 border-purple-800 text-purple-300 text-[10px] gap-1">
                            <Shield className="h-3 w-3" aria-hidden="true" /> Admin
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-slate-700 text-slate-300 text-[10px] gap-1"
                          >
                            <GraduationCap className="h-3 w-3 text-sky-400" aria-hidden="true" />{' '}
                            Étudiant
                          </Badge>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          title="Cliquer pour basculer le statut"
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                            user.is_active
                              ? 'border-emerald-800 bg-emerald-950/40 text-emerald-400 hover:bg-emerald-950/70'
                              : 'border-red-800 bg-red-950/40 text-red-400 hover:bg-red-950/70'
                          }`}
                        >
                          {user.is_active ? '● Actif' : '○ Suspendu'}
                        </button>
                      </td>

                      <td className="py-3 px-3 text-slate-400" suppressHydrationWarning>
                        {formatDate(user.created_at, locale)}
                      </td>

                      <td className="py-3 px-3 text-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Actions pour ${user.full_name || user.email}`}
                              className="h-9 w-9 text-slate-400 hover:text-white"
                            >
                              <MoreVertical className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-52 bg-slate-900 border-slate-800 text-slate-200"
                          >
                            <DropdownMenuLabel className="text-xs text-slate-400">
                              Gestion utilisateur
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-slate-800" />
                            <DropdownMenuItem
                              onClick={() => setSelectedUser(user)}
                              className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                            >
                              <Eye className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" /> Voir
                              fiche complète
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleToggleStatus(user)}
                              className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                            >
                              {user.is_active ? (
                                <>
                                  <UserX className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />{' '}
                                  Suspendre le compte
                                </>
                              ) : (
                                <>
                                  <UserCheck
                                    className="h-3.5 w-3.5 text-emerald-400"
                                    aria-hidden="true"
                                  />{' '}
                                  Réactiver le compte
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleToggleRole(user)}
                              className="cursor-pointer text-xs flex items-center gap-2 hover:bg-slate-800"
                            >
                              {user.role === 'admin' ? (
                                <>
                                  <GraduationCap
                                    className="h-3.5 w-3.5 text-slate-400"
                                    aria-hidden="true"
                                  />{' '}
                                  Rétrograder Étudiant
                                </>
                              ) : (
                                <>
                                  <Shield
                                    className="h-3.5 w-3.5 text-purple-400"
                                    aria-hidden="true"
                                  />{' '}
                                  Promouvoir Administrateur
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedUser && (
        <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
          <DialogContent className="max-w-md bg-slate-950 border-slate-800 text-slate-100">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
                Fiche Utilisateur
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Informations académiques et coordonnées
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-800 bg-slate-900/60">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-900/50 border border-sky-700 text-base font-bold text-sky-300 shrink-0">
                  {selectedUser.full_name?.substring(0, 2).toUpperCase() || 'ET'}
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-slate-100 text-sm truncate">
                    {selectedUser.full_name}
                  </h4>
                  <p className="text-xs text-slate-400 truncate">{selectedUser.email}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <Badge variant="outline" className="text-[10px] border-slate-700">
                      {selectedUser.role.toUpperCase()}
                    </Badge>
                    <Badge
                      className={`text-[10px] ${
                        selectedUser.is_active
                          ? 'bg-emerald-950 text-emerald-400'
                          : 'bg-red-950 text-red-400'
                      }`}
                    >
                      {selectedUser.is_active ? 'Compte Actif' : 'Compte Suspendu'}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/40 space-y-1">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Building className="h-3 w-3 text-sky-400" aria-hidden="true" /> Établissement
                  </span>
                  <p className="font-medium text-slate-200">
                    {selectedUser.university || 'Université de Nouakchott'}
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/40 space-y-1">
                  <span className="text-slate-400 flex items-center gap-1">
                    <GraduationCap className="h-3 w-3 text-emerald-400" aria-hidden="true" /> Filière
                  </span>
                  <p className="font-medium text-slate-200">
                    {selectedUser.field_of_study || 'Géosciences'}
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/40 space-y-1">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-purple-400" aria-hidden="true" /> Inscription
                  </span>
                  <p className="font-medium text-slate-200" suppressHydrationWarning>
                    {formatDate(selectedUser.created_at, locale)}
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/40 space-y-1">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Download className="h-3 w-3 text-amber-400" aria-hidden="true" /> Langue préférée
                  </span>
                  <p className="font-medium text-slate-200">
                    {selectedUser.preferred_locale === 'ar' ? 'العربية' : 'Français'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <Button
                type="button"
                variant={selectedUser.is_active ? 'destructive' : 'default'}
                size="sm"
                onClick={() => {
                  handleToggleStatus(selectedUser)
                  setSelectedUser(null)
                }}
                className="text-xs"
              >
                {selectedUser.is_active ? "Suspendre l'accès" : "Réactiver l'accès"}
              </Button>

              <Button type="button" variant="outline" size="sm" onClick={() => setSelectedUser(null)}>
                Fermer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
