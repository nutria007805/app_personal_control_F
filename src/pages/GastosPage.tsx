import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { localRepo } from '@/database/localRepo'
import { formatCLP, parseCLPInput } from '@/utils/money'
import { todayIso } from '@/utils/dates'
import type { AccountType, CategoryKind } from '@/types/domain'

function monthNow() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function GastosPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [month, setMonth] = useState(monthNow())
  const [date, setDate] = useState(todayIso())
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [description, setDescription] = useState('')
  const [note, setNote] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [newAccount, setNewAccount] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const categories = useLiveQuery(
    async () => userId ? (await db.categories.where('user_id').equals(userId).filter(c => !c.deleted_at && (c.kind === 'expense' || c.kind === 'both')).sortBy('name')) : [],
    [userId], []
  )
  const accounts = useLiveQuery(
    async () => userId ? (await db.accounts.where('user_id').equals(userId).filter(a => !a.deleted_at && a.is_active).sortBy('name')) : [],
    [userId], []
  )
  const expenses = useLiveQuery(
    async () => {
      if (!userId) return []
      const rows = await db.expenses.where('user_id').equals(userId).filter(e => !e.deleted_at && e.date.startsWith(month)).sortBy('date')
      return rows.reverse()
    },
    [userId, month], []
  )

  const total = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses])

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

  async function addAccount() {
    if (!userId || !newAccount.trim()) return
    const created = await localRepo.createAccount({
      user_id: userId,
      name: newAccount.trim(),
      type: 'cash' as AccountType,
      is_active: true,
    })
    setNewAccount('')
    setAccountId(created.id)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId) return
    const value = parseCLPInput(amount)
    if (value <= 0) { setErr('Ingresa un monto mayor a 0.'); return }
    if (!description.trim()) { setErr('La descripción es obligatoria.'); return }
    await localRepo.createExpense({
      user_id: userId,
      account_id: accountId || null,
      category_id: categoryId || null,
      reserve_id: null,
      amount: value,
      date,
      description: description.trim(),
      note: note.trim() || null,
      is_reserve_payment: false,
    })
    setAmount(''); setDescription(''); setNote('')
    setMsg('Gasto registrado.')
  }

  async function removeExpense(id: string) {
    if (!confirm('¿Eliminar este gasto?')) return
    await localRepo.deleteExpense(id)
  }

  const catName = (id: string | null) => categories.find(c => c.id === id)?.name ?? 'Sin categoría'
  const accName = (id: string | null) => accounts.find(a => a.id === id)?.name ?? 'Sin cuenta'

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gastos</h1>
          <p className="text-sm text-muted-foreground">Registra gastos reales. Nada se genera automáticamente.</p>
        </div>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
      </header>

      <section className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={onSubmit} className="rounded-xl border border-border bg-card p-5 space-y-3 lg:col-span-1">
          <h2 className="font-semibold">Nuevo gasto</h2>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Monto (CLP)</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" placeholder="Ej: 3500" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Fecha</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Cuenta</label>
              <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                <option value="">Sin cuenta</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Categoría</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
              <option value="">Sin categoría</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Descripción</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ej: Pan y leche" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Observaciones</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opcional" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          </div>
          {err && <p className="text-sm text-rose-400">{err}</p>}
          {msg && <p className="text-sm text-emerald-400">{msg}</p>}
          <button type="submit" className="w-full rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500">Guardar gasto</button>

          <div className="border-t border-border pt-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Crear rápida</p>
            <div className="flex gap-2">
              <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Nueva categoría" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
              <button type="button" onClick={() => void addCategory()} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">+</button>
            </div>
            <div className="flex gap-2">
              <input value={newAccount} onChange={(e) => setNewAccount(e.target.value)} placeholder="Nueva cuenta" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
              <button type="button" onClick={() => void addAccount()} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">+</button>
            </div>
          </div>
        </form>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Gastos del mes</h2>
            <p className="text-sm text-muted-foreground">Total: <span className="font-semibold text-rose-400">{formatCLP(total)}</span></p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-border text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Fecha</th>
                  <th className="px-3 py-2 font-medium">Descripción</th>
                  <th className="px-3 py-2 font-medium">Categoría</th>
                  <th className="px-3 py-2 font-medium">Cuenta</th>
                  <th className="px-3 py-2 font-medium">Monto</th>
                  <th className="px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2 text-muted-foreground">{e.date}</td>
                    <td className="px-3 py-2">
                      <div>{e.description}</div>
                      {e.note && <div className="text-xs text-muted-foreground">{e.note}</div>}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{catName(e.category_id)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{accName(e.account_id)}</td>
                    <td className="px-3 py-2 font-medium text-rose-400">{formatCLP(e.amount)}</td>
                    <td className="px-3 py-2 text-right">
                      <button onClick={() => void removeExpense(e.id)} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</button>
                    </td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No hay gastos registrados este mes.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
