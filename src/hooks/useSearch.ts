'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Document } from '@/types/database'

export interface SearchFilters {
  category?: string
  program?: string
  semester?: string
  format?: string
  sort?: 'recent' | 'popular' | 'views' | 'title' | 'oldest'
  date_from?: string
  date_to?: string
}

export function useSearch(initialQuery = '', delay = 300) {
  const [query, setQuery] = useState<string>(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState<string>(initialQuery)
  const [filters, setFilters] = useState<SearchFilters>({})
  const [results, setResults] = useState<Document[]>([])
  const [total, setTotal] = useState<number>(0)
  const [page, setPage] = useState<number>(1)
  const [totalPages, setTotalPages] = useState<number>(1)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query)
      setPage(1)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [query, delay])

  const performSearch = useCallback(async () => {
    const hasFilters = Object.values(filters).some((v) => v !== undefined && v !== '' && v !== 'all')
    if (!debouncedQuery.trim() && !hasFilters) {
      abortControllerRef.current?.abort()
      setResults([])
      setTotal(0)
      setTotalPages(1)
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
      const searchParams = new URLSearchParams()
      if (debouncedQuery.trim()) {
        searchParams.set('q', debouncedQuery.trim())
      }
      if (filters.category && filters.category !== 'all') searchParams.set('category', filters.category)
      if (filters.program && filters.program !== 'all') searchParams.set('program', filters.program)
      if (filters.semester && filters.semester !== 'all') searchParams.set('semester', filters.semester)
      if (filters.format && filters.format !== 'all') searchParams.set('format', filters.format)
      if (filters.sort) searchParams.set('sort', filters.sort)
      if (filters.date_from) searchParams.set('date_from', filters.date_from)
      if (filters.date_to) searchParams.set('date_to', filters.date_to)
      searchParams.set('page', page.toString())
      searchParams.set('limit', '12')

      const res = await fetch(`/api/search?${searchParams.toString()}`, {
        signal: controller.signal,
      })

      const data = await res.json()
      if (controller.signal.aborted) return

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Search request failed')
      }

      setResults(data.data || [])
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted) {
        return
      }
      setError(err.message || 'An error occurred during search')
      setResults([])
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }, [debouncedQuery, filters, page])

  useEffect(() => {
    performSearch()
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [performSearch])

  const updateFilters = (newFilters: Partial<SearchFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
    setPage(1)
  }

  const clearFilters = () => {
    setFilters({})
    setPage(1)
  }

  return {
    query,
    setQuery,
    debouncedQuery,
    filters,
    setFilters: updateFilters,
    clearFilters,
    results,
    total,
    page,
    totalPages,
    setPage,
    isLoading,
    error,
    refresh: performSearch,
  }
}
