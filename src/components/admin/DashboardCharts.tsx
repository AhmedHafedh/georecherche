'use client'

import React from 'react'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { AdminStats } from '@/lib/admin-data'

interface DashboardChartsProps {
  stats: AdminStats
  isLoading?: boolean
}

export function DashboardCharts({ stats, isLoading = false }: DashboardChartsProps) {
  const topCategories = stats.documentsByCategory.slice(0, 8)
  const hasMonthlyData = stats.downloadsByMonth.some((m) => m.downloads > 0 || m.uploads > 0)
  const hasCategoryData = topCategories.some((c) => c.count > 0)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Monthly Downloads & Uploads AreaChart */}
      <Card className="lg:col-span-2 border-slate-800 bg-slate-900/70">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold text-slate-100">
                Évolution Mensuelle (6 derniers mois)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Téléchargements enregistrés et nouveaux documents ajoutés par mois réel
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-sky-800 bg-sky-950/40 text-sky-400 text-[10px]">
              Données réelles
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-72 w-full rounded-lg bg-slate-800/40 animate-pulse" />
          ) : !hasMonthlyData ? (
            <div className="h-72 w-full flex flex-col items-center justify-center text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl p-6">
              <p className="font-medium text-slate-300">Aucune activité mensuelle enregistrée sur les 6 derniers mois</p>
              <p className="mt-1 text-slate-500">
                Le graphique se mettra automatiquement à jour dès qu&apos;un document sera ajouté ou téléchargé.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={stats.downloadsByMonth} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="downloadsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="uploadsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="downloads"
                    name="Téléchargements"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#downloadsGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="uploads"
                    name="Ajouts de documents"
                    stroke="#34d399"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#uploadsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Documents by Category BarChart */}
      <Card className="border-slate-800 bg-slate-900/70">
        <CardHeader>
          <CardTitle className="text-base font-semibold text-slate-100">
            Documents par Catégorie
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            {isLoading
              ? 'Calcul de la répartition...'
              : `Répartition réelle des ${stats.totalDocuments.toLocaleString('fr-FR')} ressource(s) active(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-72 w-full rounded-lg bg-slate-800/40 animate-pulse" />
          ) : !hasCategoryData ? (
            <div className="h-72 w-full flex flex-col items-center justify-center text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl p-6">
              <p className="font-medium text-slate-300">Aucun document classé</p>
              <p className="mt-1 text-slate-500">
                Ajoutez des documents dans les catégories pour visualiser leur répartition.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={topCategories}
                  layout="vertical"
                  margin={{ top: 5, right: 12, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} horizontal={false} />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    width={110}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Nombre de documents" radius={[0, 4, 4, 0]}>
                    {topCategories.map((entry, index) => (
                      <Cell key={`cell-${entry.id || index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
