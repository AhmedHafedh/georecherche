'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { AdminStatsResponse, Json } from '@/types/database'
import { isUuid, mapSupabaseError } from '@/lib/security'

const MONTH_LABELS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc']

const manageUserSchema = z.object({
  is_active: z.boolean().optional(),
  role: z.enum(['student', 'admin']).optional(),
})

const documentStatusSchema = z.enum(['published', 'draft', 'archived'])

export async function getStats(): Promise<{ success: boolean; data?: AdminStatsResponse; error?: string }> {
  try {
    await requireAdmin()
    const supabase = await createClient()

    const now = new Date()
    const sixMonthsStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1))

    const [
      studentsCountRes,
      documentsCountRes,
      categoriesCountRes,
      downloadsCountRes,
      popularDocsRes,
      recentUsersRes,
      recentActivityRes,
      recentDownloadsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('documents').select('id', { count: 'exact', head: true }).eq('is_deleted', false),
      supabase.from('categories').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('downloads').select('id', { count: 'exact', head: true }),
      supabase
        .from('documents')
        .select('id, title, download_count, view_count, category:categories(name_fr)')
        .eq('is_deleted', false)
        .order('download_count', { ascending: false })
        .limit(10),
      supabase
        .from('profiles')
        .select('id, email, full_name, avatar_url, role, is_active, created_at')
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('activity_logs')
        .select('id, user_id, action, resource_type, resource_id, metadata, ip_address, created_at, user:profiles(email, full_name)')
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('downloads')
        .select('downloaded_at')
        .gte('downloaded_at', sixMonthsStart.toISOString()),
    ])

    const totalStudents = studentsCountRes.count || 0
    const totalDocuments = documentsCountRes.count || 0
    const totalCategories = categoriesCountRes.count || 0
    const totalDownloads = downloadsCountRes.count || 0

    const popularDocuments = (popularDocsRes.data || []).map((doc: Record<string, unknown>) => {
      const cat = doc.category as { name_fr?: string } | Array<{ name_fr?: string }> | null
      const categoryName = Array.isArray(cat) ? cat[0]?.name_fr : cat?.name_fr
      return {
        id: String(doc.id),
        title: String(doc.title),
        download_count: Number(doc.download_count || 0),
        view_count: Number(doc.view_count || 0),
        category_name: categoryName || 'Général',
      }
    })

    const recentUsers = (recentUsersRes.data || []).map((u: Record<string, unknown>) => ({
      id: String(u.id),
      email: String(u.email),
      full_name: (u.full_name as string | null) ?? null,
      avatar_url: (u.avatar_url as string | null) ?? null,
      created_at: String(u.created_at),
      role: String(u.role),
      is_active: Boolean(u.is_active),
    }))

    const recentActivity = (recentActivityRes.data || []).map((log: Record<string, unknown>) => {
      const usr = log.user as { email?: string; full_name?: string | null } | Array<{ email?: string; full_name?: string | null }> | null
      const resolvedUser = Array.isArray(usr) ? usr[0] : usr
      return {
        id: String(log.id),
        action: String(log.action),
        resource_type: (log.resource_type as string | null) ?? null,
        resource_id: (log.resource_id as string | null) ?? null,
        created_at: String(log.created_at),
        ip_address: (log.ip_address as string | null) ?? null,
        user_email: resolvedUser?.email || 'Système',
        user_name: resolvedUser?.full_name ?? null,
        metadata: (log.metadata as Json | null) ?? null,
      }
    })

    // Real 6-month aggregation from downloads.downloaded_at
    const monthBuckets = new Map<string, { month: string; downloads: number }>()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
      const label = `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCFullYear().toString().slice(2)}`
      monthBuckets.set(key, { month: label, downloads: 0 })
    }

    for (const row of recentDownloadsRes.data || []) {
      const ts = (row as { downloaded_at?: string }).downloaded_at
      if (!ts) continue
      const dt = new Date(ts)
      if (Number.isNaN(dt.getTime())) continue
      const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`
      const bucket = monthBuckets.get(key)
      if (bucket) {
        bucket.downloads += 1
      }
    }

    const stats: AdminStatsResponse = {
      totalStudents,
      totalDocuments,
      totalCategories,
      totalDownloads,
      popularDocuments,
      recentUsers,
      recentActivity,
      downloadsByMonth: Array.from(monthBuckets.values()),
    }

    return { success: true, data: stats }
  } catch (err) {
    console.error('getStats action error:', err)
    const msg = err instanceof Error ? err.message : 'Erreur lors de la récupération des statistiques'
    return { success: false, error: msg }
  }
}

export async function manageUser(
  userId: string,
  updates: { is_active?: boolean; role?: 'student' | 'admin' }
) {
  try {
    const adminUser = await requireAdmin()
    if (!isUuid(userId)) {
      return { success: false, error: 'Identifiant utilisateur invalide' }
    }

    const parsed = manageUserSchema.safeParse(updates)
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || 'Paramètres de mise à jour invalides',
      }
    }

    const updatePayload: Record<string, unknown> = {}
    if (parsed.data.is_active !== undefined) updatePayload.is_active = parsed.data.is_active
    if (parsed.data.role !== undefined) updatePayload.role = parsed.data.role

    if (Object.keys(updatePayload).length === 0) {
      return { success: false, error: 'Aucun champ valide à mettre à jour' }
    }

    if (userId === adminUser.id) {
      if (updatePayload.is_active === false) {
        return { success: false, error: 'Impossible de désactiver votre propre compte administrateur' }
      }
      if (updatePayload.role && updatePayload.role !== 'admin') {
        return { success: false, error: 'Impossible de rétrograder votre propre compte administrateur' }
      }
    }

    const supabase = await createClient()
    const { data: updatedProfile, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select()
      .single()

    if (error) {
      return { success: false, error: mapSupabaseError(error).message }
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: adminUser.id,
        action:
          updatePayload.is_active === false
            ? 'suspend_user'
            : updatePayload.is_active === true
              ? 'activate_user'
              : 'update_user_role',
        resource_type: 'user',
        resource_id: userId,
        metadata: updatePayload,
      })
    } catch {}

    revalidatePath('/users')
    return { success: true, data: updatedProfile }
  } catch (err) {
    console.error('manageUser action error:', err)
    const msg = err instanceof Error ? err.message : 'Erreur lors de la gestion utilisateur'
    return { success: false, error: msg }
  }
}

export async function publishDocument(documentId: string, status: 'published' | 'draft' | 'archived') {
  try {
    const adminUser = await requireAdmin()
    if (!isUuid(documentId)) {
      return { success: false, error: 'Identifiant de document invalide' }
    }

    const parsedStatus = documentStatusSchema.safeParse(status)
    if (!parsedStatus.success) {
      return { success: false, error: 'Statut de document invalide' }
    }

    const supabase = await createClient()
    const updatePayload: Record<string, unknown> = {
      status: parsedStatus.data,
    }
    if (parsedStatus.data === 'published') {
      updatePayload.published_at = new Date().toISOString()
    }

    const { data: doc, error } = await supabase
      .from('documents')
      .update(updatePayload)
      .eq('id', documentId)
      .select()
      .single()

    if (error) {
      return { success: false, error: mapSupabaseError(error).message }
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: adminUser.id,
        action: 'change_document_status',
        resource_type: 'document',
        resource_id: documentId,
        metadata: { new_status: parsedStatus.data },
      })
    } catch {}

    revalidatePath('/resources')
    revalidatePath(`/documents/${documentId}`)
    revalidatePath('/', 'layout')

    return { success: true, data: doc }
  } catch (err) {
    console.error('publishDocument action error:', err)
    const msg = err instanceof Error ? err.message : 'Erreur lors du changement de statut'
    return { success: false, error: msg }
  }
}

export async function restoreDocument(documentId: string) {
  try {
    const adminUser = await requireAdmin()
    if (!isUuid(documentId)) {
      return { success: false, error: 'Identifiant de document invalide' }
    }

    const supabase = await createClient()
    const { data: doc, error } = await supabase
      .from('documents')
      .update({
        is_deleted: false,
        deleted_at: null,
      })
      .eq('id', documentId)
      .select()
      .single()

    if (error) {
      return { success: false, error: mapSupabaseError(error).message }
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: adminUser.id,
        action: 'restore_document',
        resource_type: 'document',
        resource_id: documentId,
      })
    } catch {}

    revalidatePath('/trash')
    revalidatePath('/resources')

    return { success: true, data: doc }
  } catch (err) {
    console.error('restoreDocument action error:', err)
    const msg = err instanceof Error ? err.message : 'Erreur lors de la restauration du document'
    return { success: false, error: msg }
  }
}

export async function emptyTrash() {
  try {
    const adminUser = await requireAdmin()
    const supabase = await createClient()

    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('is_deleted', true)

    if (error) {
      return { success: false, error: mapSupabaseError(error).message }
    }

    try {
      await supabase.from('activity_logs').insert({
        user_id: adminUser.id,
        action: 'empty_trash',
        resource_type: 'trash',
      })
    } catch {}

    revalidatePath('/trash')
    revalidatePath('/resources')

    return { success: true, message: 'La corbeille a été vidée avec succès' }
  } catch (err) {
    console.error('emptyTrash action error:', err)
    const msg = err instanceof Error ? err.message : 'Erreur lors de la vidange de la corbeille'
    return { success: false, error: msg }
  }
}
