'use client'

import { useContext } from 'react'
import { CategoriesContext } from '@/components/providers/CategoriesProvider'

export function useCategories() {
  return useContext(CategoriesContext)
}
