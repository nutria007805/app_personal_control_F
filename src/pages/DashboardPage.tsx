import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownCircle, ArrowUpCircle, PiggyBank, Wallet, Landmark, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { computeBalance } from '@/services/finance/balance'
import { formatCLP } from '@/utils/money'

function monthNow() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function DashboardPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const month = monthNow()

  const data = useLiveQuery(async () => {
    if (!userId) return null
    const [incomes, expenses, savingsMovements, reserveMovements, budgets, reserves, savingsGoals] = await Promise.all([
      db.incomes.where('user_id').equals(userId).filter((x) => !x.deleted_at).toArray(),
      db.expenses.where('user_id').equals(userId).filter((x) => !x.deleted_at).toArray(),
      db.savings_movements.where('user_id').equals(userId).filter((x) => !x.deleted_at).toArray(),
      db.reserve_movements.where('user_id').equals(userId).filter((x) => !x.deleted_at).toArray(),
      db.budgets.where('[user_id+month]').equals([userId, month]).filter((x) => !x.deleted_at).toArray(),
      db.reserves.where('user_id').equals(userId).filter((x) => !x.deleted_at && (x.status === 'active' || x.status === 'funded')).toArray(),
      db.savings_goals.where('user_id').equals(userId).filter((x) => !x.deleted_at && x.is_active).toArray(),
    ])
    return { incomes, expenses, savingsMovements, reserveMovements, budgets, reserves, savingsGoals }
  }, [userId, month], null)

  const summary = useMemo(() => {
    if (!data) return null
    const balance = computeBalance(data)
    const monthIncomes = data.incomes.filter((i) => i.date.startsWith(month) && i.status === 'confirmed')
    const monthExpenses = data.expenses.filter((e) => e.date.startsWith(month))
    const monthIncomeTotal = monthIncomes.reduce((s, i) => s + (i.actual_amount ?? i.expected_amount ?? 0), 0)
    const monthExpenseTotal = monthExpenses.reduce((s, e) => s + e.amount, 0)
    const budgetLimit = data.budgets.reduce((s, b) => s + b.limit_amount, 0)
    const budgetSpent = monthExpenseTotal // simplificación v1: total del mes
    const budgetAvailable = budgetLimit - budgetSpent
    const savingsTarget = data.savingsGoals.reduce((s, g) => s + g.target_amount, 0)
    const savingsProgress = savingsTarget > 0 ? Math.min(100, Math.round((Math.max(0, balance.savedMoney) / savingsTarget) * 100)) : 0
    return { balance, monthIncomeTotal, monthExpenseTotal, budgetLimit, budgetAvailable, savingsTarget, savingsProgress }
  }, [data, month])

  const b = summary?.balance

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Resumen real de tus finanzas ({month}).</p>
        </div>
        <div className="flex gap-2">
          <Link to="/ingresos" className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">
            <ArrowDownCircle className="h-4 w-4" /> Ingresos
          </Link>
          <Link to="/gastos" className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500">
            <ArrowUpCircle className="h-4 w-4" /> Gastos
          </Link>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Saldo real" value={formatCLP(b?.realBalance ?? 0)} subtitle="Dinero disponible real" icon={Wallet} tone="default" />
        <StatCard title="Reservado" value={formatCLP(b?.reservedMoney ?? 0)} subtitle="Obligaciones apartadas" icon={Landmark} tone="amber" />
        <StatCard title="Ahorrado" value={formatCLP(b?.savedMoney ?? 0)} subtitle="Ahorro neto" icon={PiggyBank} tone="emerald" />
        <StatCard title="Libre" value={formatCLP(b?.freeMoney ?? 0)} subtitle="Real - reservado" icon={TrendingUp} tone="blue" />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Ingresos confirmados (mes)" value={formatCLP(summary?.monthIncomeTotal ?? 0)} subtitle="Solo confirmados" icon={ArrowDownCircle} tone="emerald" />
        <StatCard title="Gastos (mes)" value={formatCLP(summary?.monthExpenseTotal ?? 0)} subtitle="Gastos registrados" icon={ArrowUpCircle} tone="rose" />
        <StatCard title="Presupuesto disponible" value={formatCLP(summary?.budgetAvailable ?? 0)} subtitle={summary?.budgetLimit ? `Límite: ${formatCLP(summary.budgetLimit)}` : 'Sin presupuesto configurado'} icon={Wallet} tone={((summary?.budgetAvailable ?? 0) < 0) ? 'rose' : 'default'} />
        <StatCard title="Progreso ahorro" value={`${summary?.savingsProgress ?? 0}%`} subtitle={summary?.savingsTarget ? `Meta total: ${formatCLP(summary.savingsTarget)}` : 'Sin metas activas'} icon={PiggyBank} tone="emerald" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Próximas obligaciones</h2>
          <div className="mt-4 space-y-3">
            {(data?.reserves ?? []).length === 0 && <p className="text-sm text-muted-foreground">No hay reservas activas.</p>}
            {(data?.reserves ?? []).slice(0, 6).map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.due_date ?? 'Sin fecha'} · {r.status}</p>
                </div>
                <p className="text-amber-400">{formatCLP(r.target_amount)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Estado rápido</h2>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>Ingresos confirmados cuentan al saldo. Los esperados no.</li>
            <li>Reservas y ahorros no se cuentan como gasto de consumo.</li>
            <li>Datos guardados localmente (offline-first) y listos para sincronizar.</li>
            <li>Mes actual: <span className="text-foreground">{month}</span></li>
          </ul>
        </div>
      </section>
    </div>
  )
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone,
}: {
  title: string
  value: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  tone: 'default' | 'amber' | 'emerald' | 'blue' | 'rose'
}) {
  const tones = {
    default: 'text-foreground',
    amber: 'text-amber-400',
    emerald: 'text-emerald-400',
    blue: 'text-sky-400',
    rose: 'text-rose-400',
  } as const
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <Icon className={`h-4 w-4 ${tones[tone]}`} />
      </div>
      <p className={`mt-3 text-2xl font-bold ${tones[tone]}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
    </div>
  )
}
