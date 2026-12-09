import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { formatCLP } from '@/utils/money'
import { downloadBlob, toCsv } from '@/utils/download'

function monthNow() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const COLORS = ['#22c55e', '#f59e0b', '#38bdf8', '#f43f5e', '#a78bfa', '#14b8a6', '#fb7185', '#84cc16']

export function EstadisticasPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [month, setMonth] = useState(monthNow())

  const data = useLiveQuery(async () => {
    if (!userId) return null
    const [incomes, expenses, categories, savingsMovements] = await Promise.all([
      db.incomes.where('user_id').equals(userId).filter((i) => !i.deleted_at).toArray(),
      db.expenses.where('user_id').equals(userId).filter((e) => !e.deleted_at).toArray(),
      db.categories.where('user_id').equals(userId).filter((c) => !c.deleted_at).toArray(),
      db.savings_movements.where('user_id').equals(userId).filter((m) => !m.deleted_at).toArray(),
    ])
    return { incomes, expenses, categories, savingsMovements }
  }, [userId], null)

  const stats = useMemo(() => {
    const incomes = (data?.incomes ?? []).filter((i) => i.date.startsWith(month))
    const expenses = (data?.expenses ?? []).filter((e) => e.date.startsWith(month))
    const savings = (data?.savingsMovements ?? []).filter((m) => m.date.startsWith(month))
    const confirmedIncome = incomes
      .filter((i) => i.status === 'confirmed')
      .reduce((s, i) => s + (i.actual_amount ?? i.expected_amount ?? 0), 0)
    const expectedIncome = incomes
      .filter((i) => i.status === 'expected')
      .reduce((s, i) => s + (i.expected_amount ?? 0), 0)
    const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0)
    const savingsNet =
      savings.filter((m) => m.type === 'deposit').reduce((s, m) => s + m.amount, 0) -
      savings.filter((m) => m.type === 'withdrawal').reduce((s, m) => s + m.amount, 0)

    const byCategory = new Map<string, number>()
    for (const e of expenses) {
      const key = e.category_id ?? '__none__'
      byCategory.set(key, (byCategory.get(key) ?? 0) + e.amount)
    }
    const categoryRows = Array.from(byCategory.entries())
      .map(([id, total]) => {
        const cat = data?.categories.find((c) => c.id === id)
        return { name: cat?.name ?? 'Sin categoría', total }
      })
      .sort((a, b) => b.total - a.total)

    return { confirmedIncome, expectedIncome, expenseTotal, savingsNet, categoryRows, expensesCount: expenses.length }
  }, [data, month])

  const monthlyTrend = useMemo(() => {
    // últimos 6 meses incluyendo el seleccionado
    const [y, m] = month.split('-').map(Number)
    const months: string[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1)
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
    return months.map((mm) => {
      const inc = (data?.incomes ?? []).filter((i) => i.date.startsWith(mm) && i.status === 'confirmed')
        .reduce((s, i) => s + (i.actual_amount ?? i.expected_amount ?? 0), 0)
      const exp = (data?.expenses ?? []).filter((e) => e.date.startsWith(mm))
        .reduce((s, e) => s + e.amount, 0)
      return { month: mm.slice(5), ingresos: inc, gastos: exp }
    })
  }, [data, month])

  function exportCsv() {
    const rows = stats.categoryRows.map((r) => ({
      mes: month,
      categoria: r.name,
      total_gastado_clp: r.total,
    }))
    if (rows.length === 0) {
      rows.push({ mes: month, categoria: 'Sin datos', total_gastado_clp: 0 })
    }
    downloadBlob(`informe-gastos-${month}.csv`, toCsv(rows), 'text/csv;charset=utf-8')
  }

  function exportSummaryCsv() {
    const rows = monthlyTrend.map((r) => ({
      mes: r.month,
      ingresos_confirmados_clp: r.ingresos,
      gastos_clp: r.gastos,
      balance_clp: r.ingresos - r.gastos,
    }))
    downloadBlob(`resumen-mensual-${month}.csv`, toCsv(rows), 'text/csv;charset=utf-8')
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Estadísticas</h1>
          <p className="text-sm text-muted-foreground">Resumen visual de tus finanzas por mes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <button onClick={exportCsv} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">CSV categorías</button>
          <button onClick={exportSummaryCsv} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">CSV resumen</button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi title="Ingresos confirmados" value={formatCLP(stats.confirmedIncome)} tone="emerald" />
        <Kpi title="Ingresos esperados (pend.)" value={formatCLP(stats.expectedIncome)} tone="amber" />
        <Kpi title="Gastos del mes" value={formatCLP(stats.expenseTotal)} tone="rose" />
        <Kpi title="Ahorro neto del mes" value={formatCLP(stats.savingsNet)} tone="blue" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-4">Ingresos vs gastos (últimos 6 meses)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(value) => formatCLP(Number(value ?? 0))} />
                <Legend />
                <Bar dataKey="ingresos" fill="#22c55e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="gastos" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-4">Gastos por categoría ({month})</h2>
          {stats.categoryRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay gastos en este mes.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stats.categoryRows} dataKey="total" nameKey="name" outerRadius={95} label={(e) => e.name}>
                    {stats.categoryRows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value) => formatCLP(Number(value ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold mb-4">Detalle por categoría ({month})</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead className="border-b border-border text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Categoría</th>
                <th className="px-3 py-2 font-medium">Total gastado</th>
                <th className="px-3 py-2 font-medium">% del gasto</th>
              </tr>
            </thead>
            <tbody>
              {stats.categoryRows.map((row) => {
                const pct = stats.expenseTotal > 0 ? Math.round((row.total / stats.expenseTotal) * 100) : 0
                return (
                  <tr key={row.name} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2">{row.name}</td>
                    <td className="px-3 py-2 text-rose-400">{formatCLP(row.total)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{pct}%</td>
                  </tr>
                )
              })}
              {stats.categoryRows.length === 0 && (
                <tr><td colSpan={3} className="px-3 py-8 text-center text-muted-foreground">Sin datos para este mes.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Movimientos registrados este mes: {stats.expensesCount} gastos.</p>
      </section>
    </div>
  )
}

function Kpi({ title, value, tone }: { title: string; value: string; tone: 'emerald' | 'amber' | 'rose' | 'blue' }) {
  const toneClass = { emerald: 'text-emerald-400', amber: 'text-amber-400', rose: 'text-rose-400', blue: 'text-sky-400' }[tone]
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className={`mt-3 text-2xl font-bold ${toneClass}`}>{value}</p>
    </div>
  )
}
