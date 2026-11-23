'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Category } from '@/types/database'

interface UseCategoriesResult {
  categories: Category[]
  flatCategories: Category[]
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useCategories(): UseCategoriesResult {
  const [categories, setCategories] = useState<Category[]>([])
  const [flatCategories, setFlatCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    try {
      const res = await fetch('/api/categories', { cache: 'no-store' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success) {
        setError(json.error || 'Impossible de charger les catégories')
        return
      }
      setError(null)
      setCategories(Array.isArray(json.data) ? (json.data as Category[]) : [])
      setFlatCategories(
        Array.isArray(json.flat)
          ? (json.flat as Category[])
          : Array.isArray(json.data)
          ? (json.data as Category[])
          : []
      )
    } catch {
      setError('Erreur réseau lors du chargement des catégories')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch()

    const handleFocus = () => {
      refetch()
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refetch()
      }
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [refetch])

  return { categories, flatCategories, isLoading, error, refetch }
}
