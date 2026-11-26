'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'

export function useFavorites() {
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const [favorites, setFavorites] = useState<any[]>([])
  const [favoriteDocIds, setFavoriteDocIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)

  const fetchFavorites = useCallback(async () => {
    if (!isAuthenticated) {
      setFavorites([])
      setFavoriteDocIds(new Set())
      setIsLoading(false)
      return
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    const controller = new AbortController()
    abortControllerRef.current = controller

    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/favorites', {
        cache: 'no-store',
        signal: controller.signal,
      })
      if (controller.signal.aborted) return

      if (res.status === 401) {
        setFavorites([])
        setFavoriteDocIds(new Set())
        return
      }

      const data = await res.json().catch(() => ({}))
      if (controller.signal.aborted) return

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to fetch favorites')
      }

      const favs = Array.isArray(data.data) ? data.data : []
      setFavorites(favs)
      const ids = new Set<string>(
        favs.map((f: any) => f.document?.id || f.document_id).filter(Boolean)
      )
      setFavoriteDocIds(ids)
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted) return
      setError(err?.message || 'Error loading favorites')
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) {
      setFavorites([])
      setFavoriteDocIds(new Set())
      setIsLoading(false)
      return
    }
    fetchFavorites()
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [authLoading, isAuthenticated, fetchFavorites])

  const isFavorite = useCallback(
    (documentId: string) => favoriteDocIds.has(documentId),
    [favoriteDocIds]
  )

  const addFavorite = async (documentId: string) => {
    if (!isAuthenticated) {
      return { success: false, error: 'Unauthorized' }
    }
    try {
      setFavoriteDocIds((prev) => new Set(prev).add(documentId))

      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: documentId }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setFavoriteDocIds((prev) => {
          const next = new Set(prev)
          next.delete(documentId)
          return next
        })
        throw new Error(data.error || 'Failed to add favorite')
      }

      if (data.data) {
        const entry = data.data
        const entryDoc = Array.isArray(entry.document) ? entry.document[0] : entry.document
        const normalizedEntry = entryDoc ? { ...entry, document: entryDoc } : entry
        setFavorites((prev) => {
          const filtered = prev.filter((f) => (f.document?.id || f.document_id) !== documentId)
          return [normalizedEntry, ...filtered]
        })
      }
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to add favorite' }
    }
  }

  const removeFavorite = async (documentId: string) => {
    if (!isAuthenticated) {
      return { success: false, error: 'Unauthorized' }
    }
    const previousFavorites = favorites
    try {
      setFavoriteDocIds((prev) => {
        const next = new Set(prev)
        next.delete(documentId)
        return next
      })
      setFavorites((prev) => prev.filter((f) => (f.document?.id || f.document_id) !== documentId))

      const res = await fetch(`/api/favorites?document_id=${encodeURIComponent(documentId)}`, {
        method: 'DELETE',
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setFavoriteDocIds((prev) => new Set(prev).add(documentId))
        setFavorites(previousFavorites)
        throw new Error(data.error || 'Failed to remove favorite')
      }

      return { success: true }
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to remove favorite' }
    }
  }

  const toggleFavorite = async (documentId: string) => {
    if (isFavorite(documentId)) {
      return await removeFavorite(documentId)
    } else {
      return await addFavorite(documentId)
    }
  }

  return {
    favorites,
    isLoading: authLoading || isLoading,
    error,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    refetch: fetchFavorites,
  }
}
