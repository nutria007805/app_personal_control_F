import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { localRepo } from '@/database/localRepo'
import { formatCLP, parseCLPInput } from '@/utils/money'
import { todayIso } from '@/utils/dates'
import type { SavingsGoal } from '@/types/domain'

export function AhorrosPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [startDate, setStartDate] = useState(todayIso())
  const [targetDate, setTargetDate] = useState('')
  const [selectedGoalId, setSelectedGoalId] = useState('')
  const [movAmount, setMovAmount] = useState('')
  const [movDate, setMovDate] = useState(todayIso())
  const [movType, setMovType] = useState<'deposit' | 'withdrawal'>('deposit')
  const [movNote, setMovNote] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const goals = useLiveQuery(
    async () => userId ? db.savings_goals.where('user_id').equals(userId).filter(g => !g.deleted_at).sortBy('name') : [],
    [userId], [] as SavingsGoal[]
  )
  const movements = useLiveQuery(
    async () => userId ? db.savings_movements.where('user_id').equals(userId).filter(m => !m.deleted_at).toArray() : [],
    [userId], []
  )

  const selectedGoal = goals.find(g => g.id === selectedGoalId) ?? goals[0] ?? null
  const effectiveSelectedId = selectedGoal?.id ?? ''

  const goalRows = useMemo(() => {
    return goals.map((g) => {
      const movs = movements.filter(m => m.goal_id === g.id)
      const deposits = movs.filter(m => m.type === 'deposit').reduce((s, m) => s + m.amount, 0)
      const withdrawals = movs.filter(m => m.type === 'withdrawal').reduce((s, m) => s + m.amount, 0)
      const saved = deposits - withdrawals
      const progress = g.target_amount > 0 ? Math.min(100, Math.round((Math.max(0, saved) / g.target_amount) * 100)) : 0
      return { goal: g, saved, deposits, withdrawals, progress }
    })
  }, [goals, movements])

  const selectedMovements = useMemo(() => {
    return movements
      .filter(m => m.goal_id === effectiveSelectedId)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
  }, [movements, effectiveSelectedId])

  async function createGoal(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId) return
    if (!name.trim()) { setErr('El nombre de la meta es obligatorio.'); return }
    const targetAmount = parseCLPInput(target)
    if (targetAmount < 0) { setErr('La meta debe ser mayor o igual a 0.'); return }
    const g = await localRepo.createSavingsGoal({
      user_id: userId,
      name: name.trim(),
      target_amount: targetAmount,
      current_amount: 0,
      start_date: startDate,
      target_date: targetDate || null,
      is_active: true,
    })
    setName(''); setTarget(''); setTargetDate('')
    setSelectedGoalId(g.id)
    setMsg('Meta de ahorro creada.')
  }

  async function createExampleGoal() {
    if (!userId) return
    const exists = goals.some(g => g.name.toLowerCase().includes('600.000'))
    if (exists) { setMsg('La meta de ejemplo ya existe.'); return }
    await localRepo.createSavingsGoal({
      user_id: userId,
      name: 'Meta ejemplo $600.000',
      target_amount: 600000,
      current_amount: 0,
      start_date: todayIso(),
      target_date: null,
      is_active: true,
    })
    setMsg('Meta de ejemplo creada (editable/eliminable).')
  }

  async function addMovement(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId || !effectiveSelectedId) { setErr('Selecciona una meta.'); return }
    const amount = parseCLPInput(movAmount)
    if (amount <= 0) { setErr('El monto debe ser mayor a 0.'); return }
    await localRepo.createSavingsMovement({
      user_id: userId,
      goal_id: effectiveSelectedId,
      account_id: null,
      type: movType,
      amount,
      date: movDate,
      note: movNote.trim() || null,
    })
    // actualizar current_amount calculado
    const movs = await db.savings_movements.where('[user_id+goal_id]').equals([userId, effectiveSelectedId]).filter(m => !m.deleted_at).toArray()
    const saved = movs.filter(m => m.type === 'deposit').reduce((s, m) => s + m.amount, 0) - movs.filter(m => m.type === 'withdrawal').reduce((s, m) => s + m.amount, 0)
    await localRepo.updateSavingsGoal(effectiveSelectedId, { current_amount: Math.max(0, saved) })
    setMovAmount(''); setMovNote('')
    setMsg(movType === 'deposit' ? 'Aporte registrado.' : 'Retiro registrado.')
  }

  async function deleteGoal(goal: SavingsGoal) {
    if (!confirm(`¿Eliminar la meta "${goal.name}"?`)) return
    await localRepo.deleteSavingsGoal(goal.id)
  }

  async function deleteMovement(id: string) {
    if (!confirm('¿Eliminar este movimiento de ahorro?')) return
    await localRepo.deleteSavingsMovement(id)
    if (effectiveSelectedId) {
      const movs = await db.savings_movements.where('[user_id+goal_id]').equals([userId, effectiveSelectedId]).filter(m => !m.deleted_at).toArray()
      const saved = movs.filter(m => m.type === 'deposit').reduce((s, m) => s + m.amount, 0) - movs.filter(m => m.type === 'withdrawal').reduce((s, m) => s + m.amount, 0)
      await localRepo.updateSavingsGoal(effectiveSelectedId, { current_amount: Math.max(0, saved) })
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ahorros</h1>
          <p className="text-sm text-muted-foreground">Metas y movimientos de ahorro. Aportar a ahorro no es un gasto de consumo.</p>
        </div>
        <button onClick={() => void createExampleGoal()} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent">
          Crear meta ejemplo $600.000
        </button>
      </header>

      {err && <p className="text-sm text-rose-400">{err}</p>}
      {msg && <p className="text-sm text-emerald-400">{msg}</p>}

      <section className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={createGoal} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Nueva meta</h2>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre de la meta" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input value={target} onChange={(e) => setTarget(e.target.value)} inputMode="numeric" placeholder="Meta en CLP (ej: 600000)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Inicio</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Objetivo (opcional)</label>
              <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
            </div>
          </div>
          <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Crear meta</button>
        </form>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2 space-y-3">
          <h2 className="font-semibold">Metas</h2>
          {goalRows.length === 0 && <p className="text-sm text-muted-foreground">No hay metas de ahorro.</p>}
          {goalRows.map(({ goal, saved, progress }) => (
            <button key={goal.id} onClick={() => setSelectedGoalId(goal.id)} className={`w-full rounded-lg border p-4 text-left ${effectiveSelectedId === goal.id ? 'border-primary bg-primary/5' : 'border-border'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{goal.name}</p>
                  <p className="text-xs text-muted-foreground">{formatCLP(saved)} de {formatCLP(goal.target_amount)} · inicio {goal.start_date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-emerald-400">{progress}%</span>
                  <span onClick={(e) => { e.stopPropagation(); void deleteGoal(goal) }} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</span>
                </div>
              </div>
              <div className="mt-3 h-2 w-full rounded-full bg-muted">
                <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={addMovement} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Movimiento de ahorro</h2>
          <p className="text-xs text-muted-foreground">Meta: {selectedGoal?.name ?? 'Selecciona una meta'}</p>
          <select value={movType} onChange={(e) => setMovType(e.target.value as 'deposit' | 'withdrawal')} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
            <option value="deposit">Aporte</option>
            <option value="withdrawal">Retiro</option>
          </select>
          <input value={movAmount} onChange={(e) => setMovAmount(e.target.value)} inputMode="numeric" placeholder="Monto CLP" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input type="date" value={movDate} onChange={(e) => setMovDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input value={movNote} onChange={(e) => setMovNote(e.target.value)} placeholder="Nota (opcional)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <button type="submit" disabled={!effectiveSelectedId} className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Guardar movimiento</button>
        </form>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h2 className="font-semibold mb-3">Historial</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="border-b border-border text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Fecha</th>
                  <th className="px-3 py-2 font-medium">Tipo</th>
                  <th className="px-3 py-2 font-medium">Nota</th>
                  <th className="px-3 py-2 font-medium">Monto</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {selectedMovements.map((m) => (
                  <tr key={m.id} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2 text-muted-foreground">{m.date}</td>
                    <td className="px-3 py-2">{m.type === 'deposit' ? <span className="text-emerald-400">Aporte</span> : <span className="text-amber-400">Retiro</span>}</td>
                    <td className="px-3 py-2 text-muted-foreground">{m.note ?? '-'}</td>
                    <td className="px-3 py-2 font-medium">{formatCLP(m.amount)}</td>
                    <td className="px-3 py-2 text-right"><button onClick={() => void deleteMovement(m.id)} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</button></td>
                  </tr>
                ))}
                {selectedMovements.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">Sin movimientos para esta meta.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
