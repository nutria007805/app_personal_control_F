import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { localRepo } from '@/database/localRepo'
import { formatCLP, parseCLPInput } from '@/utils/money'
import type { CategoryKind } from '@/types/domain'

function monthNow() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function PresupuestosPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [month, setMonth] = useState(monthNow())
  const [categoryId, setCategoryId] = useState('')
  const [limitAmount, setLimitAmount] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const categories = useLiveQuery(
    async () => userId ? (await db.categories.where('user_id').equals(userId).filter(c => !c.deleted_at && (c.kind === 'expense' || c.kind === 'both')).sortBy('name')) : [],
    [userId], []
  )
  const budgets = useLiveQuery(
    async () => userId ? db.budgets.where('[user_id+month]').equals([userId, month]).filter(b => !b.deleted_at).toArray() : [],
    [userId, month], []
  )
  const expenses = useLiveQuery(
    async () => userId ? db.expenses.where('user_id').equals(userId).filter(e => !e.deleted_at && e.date.startsWith(month)).toArray() : [],
    [userId, month], []
  )

  const rows = useMemo(() => {
    return budgets.map((b) => {
      const spent = expenses.filter((e) => e.category_id === b.category_id).reduce((s, e) => s + e.amount, 0)
      const remaining = b.limit_amount - spent
      const percent = b.limit_amount > 0 ? Math.round((spent / b.limit_amount) * 100) : 0
      const category = categories.find((c) => c.id === b.category_id)
      return { budget: b, spent, remaining, percent, categoryName: category?.name ?? 'Categoría eliminada' }
    }).sort((a, b) => a.categoryName.localeCompare(b.categoryName))
  }, [budgets, expenses, categories])

  const totalLimit = rows.reduce((s, r) => s + r.budget.limit_amount, 0)
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0)

  async function addCategory() {
    if (!userId || !newCategory.trim()) return
    const created = await localRepo.createCategory({
      user_id: userId,
      name: newCategory.trim(),
      kind: 'expense' as CategoryKind,
      color: null,
      icon: null,
      is_system: false,
    })
    setNewCategory('')
    setCategoryId(created.id)
  }

  async function saveBudget(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId) return
    if (!categoryId) { setErr('Selecciona una categoría.'); return }
    const limit = parseCLPInput(limitAmount)
    if (limit < 0) { setErr('El límite no puede ser negativo.'); return }

    const existing = budgets.find((b) => b.category_id === categoryId)
    if (existing) {
      await localRepo.updateBudget(existing.id, { limit_amount: limit, month })
      setMsg('Presupuesto actualizado.')
    } else {
      await localRepo.createBudget({ user_id: userId, category_id: categoryId, month, limit_amount: limit })
      setMsg('Presupuesto guardado.')
    }
    setLimitAmount('')
  }

  async function removeBudget(id: string) {
    if (!confirm('¿Eliminar este presupuesto?')) return
    await localRepo.deleteBudget(id)
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Presupuestos</h1>
          <p className="text-sm text-muted-foreground">Define límites mensuales por categoría y controla el gasto real.</p>
        </div>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <MiniStat label="Total asignado" value={formatCLP(totalLimit)} />
        <MiniStat label="Total gastado" value={formatCLP(totalSpent)} tone="rose" />
        <MiniStat label="Disponible" value={formatCLP(totalLimit - totalSpent)} tone={totalLimit - totalSpent < 0 ? 'rose' : 'emerald'} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={saveBudget} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Asignar presupuesto</h2>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Categoría</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
              <option value="">Selecciona categoría</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Límite mensual (CLP)</label>
            <input value={limitAmount} onChange={(e) => setLimitAmount(e.target.value)} inputMode="numeric" placeholder="Ej: 60000" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          </div>
          {err && <p className="text-sm text-rose-400">{err}</p>}
          {msg && <p className="text-sm text-emerald-400">{msg}</p>}
          <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Guardar presupuesto</button>

          <div className="border-t border-border pt-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Crear categoría rápida</p>
            <div className="flex gap-2">
              <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Nueva categoría" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
              <button type="button" onClick={() => void addCategory()} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">+</button>
            </div>
          </div>
        </form>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2 space-y-4">
          <h2 className="font-semibold">Presupuestos de {month}</h2>
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No hay presupuestos para este mes.</p>}
          {rows.map((r) => {
            const warn = r.percent >= 100 ? 'danger' : r.percent >= 80 ? 'warn' : 'ok'
            const bar = warn === 'danger' ? 'bg-rose-500' : warn === 'warn' ? 'bg-amber-500' : 'bg-emerald-500'
            return (
              <div key={r.budget.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{r.categoryName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCLP(r.spent)} gastado de {formatCLP(r.budget.limit_amount)} · queda {formatCLP(r.remaining)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${warn === 'danger' ? 'text-rose-400' : warn === 'warn' ? 'text-amber-400' : 'text-emerald-400'}`}>{r.percent}%</p>
                    <button onClick={() => void removeBudget(r.budget.id)} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</button>
                  </div>
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-muted">
                  <div className={`h-2 rounded-full ${bar}`} style={{ width: `${Math.min(100, r.percent)}%` }} />
                </div>
                {warn === 'warn' && <p className="mt-2 text-xs text-amber-400">Alerta: alcanzaste el 80% del presupuesto.</p>}
                {warn === 'danger' && <p className="mt-2 text-xs text-rose-400">Alerta: superaste el 100% del presupuesto.</p>}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function MiniStat({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'emerald' | 'rose' }) {
  const toneClass = tone === 'emerald' ? 'text-emerald-400' : tone === 'rose' ? 'text-rose-400' : 'text-foreground'
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-2 text-xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  )
}
