'use client'

import * as React from 'react'
import type { Category } from '@/types/database'

export interface CategoriesValue {
  categories: Category[]
  flatCategories: Category[]
}

export const CategoriesContext = React.createContext<CategoriesValue>({ categories: [], flatCategories: [] })

/** Gives the header, the footer and the search the categories that the server already read */
export function CategoriesProvider({ value, children }: { value: CategoriesValue; children: React.ReactNode }) {
  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>
}
