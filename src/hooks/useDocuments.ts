'use client'

import { useState, useEffect, useCallback } from 'react'
import { Document, DocumentSearchParams } from '@/types/database'

export interface UseDocumentsOptions extends Partial<DocumentSearchParams> {
  autoFetch?: boolean
}

export function useDocuments(initialParams: UseDocumentsOptions = {}) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [total, setTotal] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(1)
  const [page, setPage] = useState<number>(initialParams.page || 1)
  const [pageSize, setPageSize] = useState<number>(initialParams.pageSize || 12)
  const [params, setParams] = useState<UseDocumentsOptions>(initialParams)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDocuments = useCallback(async (customParams?: Partial<DocumentSearchParams>) => {
    setIsLoading(true)
    setError(null)

    try {
      const activeParams = { ...params, ...customParams }
      const query = new URLSearchParams()

      if (activeParams.page) query.set('page', activeParams.page.toString())
      if (activeParams.pageSize) query.set('limit', activeParams.pageSize.toString())
      if (activeParams.categoryId) query.set('categoryId', activeParams.categoryId)
      if (activeParams.moduleId) query.set('moduleId', activeParams.moduleId)
      if (activeParams.format) query.set('format', activeParams.format)
      if (activeParams.source) query.set('source', activeParams.source)
      if (activeParams.status) query.set('status', activeParams.status)
      if (activeParams.query) query.set('q', activeParams.query)
      if (activeParams.sortBy) query.set('sortBy', activeParams.sortBy)
      if (activeParams.sortOrder) query.set('sortOrder', activeParams.sortOrder)
      if (activeParams.isFeatured !== undefined) query.set('isFeatured', String(activeParams.isFeatured))

      const res = await fetch(`/api/documents?${query.toString()}`)
      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to fetch documents')
      }

      setDocuments(data.data || [])
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
      setPage(data.page || 1)
      setPageSize(data.pageSize || 12)
    } catch (err: any) {
      setError(err.message || 'An error occurred while loading documents')
      setDocuments([])
    } finally {
      setIsLoading(false)
    }
  }, [params])

  useEffect(() => {
    if (initialParams.autoFetch !== false) {
      fetchDocuments()
    }
  }, [fetchDocuments, initialParams.autoFetch])

  const updateFilters = (newFilters: Partial<DocumentSearchParams>) => {
    setParams((prev) => ({ ...prev, ...newFilters, page: 1 }))
  }

  const changePage = (newPage: number) => {
    setParams((prev) => ({ ...prev, page: newPage }))
  }

  return {
    documents,
    total,
    totalPages,
    page,
    pageSize,
    isLoading,
    error,
    refetch: fetchDocuments,
    setFilters: updateFilters,
    setPage: changePage,
    setPageSize: (size: number) => setParams((prev) => ({ ...prev, pageSize: size, page: 1 })),
  }
}
