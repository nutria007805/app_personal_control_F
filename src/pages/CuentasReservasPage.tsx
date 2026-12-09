import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { localRepo } from '@/database/localRepo'
import { formatCLP, parseCLPInput } from '@/utils/money'
import { todayIso } from '@/utils/dates'
import type { AccountType, Reserve, ReserveStatus } from '@/types/domain'

export function CuentasReservasPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  // Cuentas
  const [accName, setAccName] = useState('')
  const [accType, setAccType] = useState<AccountType>('cash')

  // Reservas
  const [resName, setResName] = useState('')
  const [resTarget, setResTarget] = useState('')
  const [resDueDate, setResDueDate] = useState('')
  const [selectedReserveId, setSelectedReserveId] = useState('')
  const [movAmount, setMovAmount] = useState('')
  const [movDate, setMovDate] = useState(todayIso())
  const [movType, setMovType] = useState<'fund' | 'release'>('fund')
  const [movNote, setMovNote] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const accounts = useLiveQuery(async () => userId ? db.accounts.where('user_id').equals(userId).filter(a => !a.deleted_at).sortBy('name') : [], [userId], [])
  const reserves = useLiveQuery(async () => userId ? db.reserves.where('user_id').equals(userId).filter(r => !r.deleted_at).sortBy('name') : [], [userId], [] as Reserve[])
  const reserveMovements = useLiveQuery(async () => userId ? db.reserve_movements.where('user_id').equals(userId).filter(m => !m.deleted_at).toArray() : [], [userId], [])

  const selectedReserve = reserves.find(r => r.id === selectedReserveId) ?? reserves[0] ?? null
  const effectiveReserveId = selectedReserve?.id ?? ''

  const reserveRows = useMemo(() => {
    return reserves.map((r) => {
      const movs = reserveMovements.filter(m => m.reserve_id === r.id)
      const funded = movs.filter(m => m.type === 'fund').reduce((s, m) => s + m.amount, 0)
      const released = movs.filter(m => m.type === 'release').reduce((s, m) => s + m.amount, 0)
      const available = funded - released
      const progress = r.target_amount > 0 ? Math.min(100, Math.round((Math.max(0, available) / r.target_amount) * 100)) : 0
      return { reserve: r, funded, released, available, progress }
    })
  }, [reserves, reserveMovements])

  const selectedMovs = useMemo(() => reserveMovements.filter(m => m.reserve_id === effectiveReserveId).sort((a,b)=> a.date < b.date ? 1 : -1), [reserveMovements, effectiveReserveId])

  async function addAccount(e: React.FormEvent) {
    e.preventDefault()
    if (!userId || !accName.trim()) return
    await localRepo.createAccount({ user_id: userId, name: accName.trim(), type: accType, is_active: true })
    setAccName('')
    setMsg('Cuenta creada.')
  }

  async function removeAccount(id: string) {
    if (!confirm('¿Eliminar esta cuenta?')) return
    await localRepo.deleteAccount(id)
  }

  async function createReserve(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId || !resName.trim()) { setErr('El nombre de la reserva es obligatorio.'); return }
    const target = parseCLPInput(resTarget)
    const r = await localRepo.createReserve({
      user_id: userId,
      name: resName.trim(),
      category_id: null,
      target_amount: target,
      funded_amount: 0,
      due_date: resDueDate || null,
      status: 'active' as ReserveStatus,
    })
    setResName(''); setResTarget(''); setResDueDate('')
    setSelectedReserveId(r.id)
    setMsg('Reserva creada.')
  }

  async function addReserveMovement(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId || !effectiveReserveId) { setErr('Selecciona una reserva.'); return }
    const amount = parseCLPInput(movAmount)
    if (amount <= 0) { setErr('Monto debe ser mayor a 0.'); return }
    await localRepo.createReserveMovement({
      user_id: userId,
      reserve_id: effectiveReserveId,
      type: movType,
      amount,
      date: movDate,
      note: movNote.trim() || null,
    })
    const movs = await db.reserve_movements.where('[user_id+reserve_id]').equals([userId, effectiveReserveId]).filter(m => !m.deleted_at).toArray()
    const available = movs.filter(m => m.type === 'fund').reduce((s,m)=>s+m.amount,0) - movs.filter(m => m.type === 'release').reduce((s,m)=>s+m.amount,0)
    await localRepo.updateReserve(effectiveReserveId, { funded_amount: Math.max(0, available) })
    setMovAmount(''); setMovNote('')
    setMsg(movType === 'fund' ? 'Reserva financiada.' : 'Liberación registrada.')
  }

  async function removeReserve(id: string) {
    if (!confirm('¿Eliminar esta reserva?')) return
    await localRepo.deleteReserve(id)
  }

  async function removeReserveMovement(id: string) {
    if (!confirm('¿Eliminar este movimiento de reserva?')) return
    await localRepo.deleteReserveMovement(id)
    if (effectiveReserveId) {
      const movs = await db.reserve_movements.where('[user_id+reserve_id]').equals([userId, effectiveReserveId]).filter(m => !m.deleted_at).toArray()
      const available = movs.filter(m => m.type === 'fund').reduce((s,m)=>s+m.amount,0) - movs.filter(m => m.type === 'release').reduce((s,m)=>s+m.amount,0)
      await localRepo.updateReserve(effectiveReserveId, { funded_amount: Math.max(0, available) })
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Cuentas y reservas</h1>
        <p className="text-sm text-muted-foreground">Cuentas para registrar movimientos y reservas para obligaciones (no son gasto hasta pagarse).</p>
      </header>

      {err && <p className="text-sm text-rose-400">{err}</p>}
      {msg && <p className="text-sm text-emerald-400">{msg}</p>}

      <section className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={addAccount} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Cuentas</h2>
          <input value={accName} onChange={(e) => setAccName(e.target.value)} placeholder="Nombre (Ej: Efectivo, Banco)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <select value={accType} onChange={(e) => setAccType(e.target.value as AccountType)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
            <option value="cash">Efectivo</option>
            <option value="bank">Banco</option>
            <option value="other">Otro</option>
          </select>
          <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Agregar cuenta</button>
          <div className="space-y-2 pt-2">
            {accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
                <div>
                  <p className="font-medium">{a.name}</p>
                  <p className="text-xs text-muted-foreground">{a.type}</p>
                </div>
                <button onClick={() => void removeAccount(a.id)} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</button>
              </div>
            ))}
            {accounts.length === 0 && <p className="text-sm text-muted-foreground">Sin cuentas.</p>}
          </div>
        </form>

        <form onSubmit={createReserve} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Nueva reserva</h2>
          <input value={resName} onChange={(e) => setResName(e.target.value)} placeholder="Ej: Electricidad marzo" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input value={resTarget} onChange={(e) => setResTarget(e.target.value)} inputMode="numeric" placeholder="Monto objetivo CLP" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Fecha objetivo (opcional)</label>
            <input type="date" value={resDueDate} onChange={(e) => setResDueDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Crear reserva</button>
          <p className="text-xs text-muted-foreground">Una reserva aparta dinero, pero no cuenta como gasto pagado hasta que registres el pago.</p>
        </form>

        <form onSubmit={addReserveMovement} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Movimiento de reserva</h2>
          <p className="text-xs text-muted-foreground">Reserva: {selectedReserve?.name ?? 'Selecciona una reserva'}</p>
          <select value={movType} onChange={(e) => setMovType(e.target.value as 'fund' | 'release')} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
            <option value="fund">Aportar a reserva</option>
            <option value="release">Liberar reserva</option>
          </select>
          <input value={movAmount} onChange={(e) => setMovAmount(e.target.value)} inputMode="numeric" placeholder="Monto CLP" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input type="date" value={movDate} onChange={(e) => setMovDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input value={movNote} onChange={(e) => setMovNote(e.target.value)} placeholder="Nota (opcional)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <button type="submit" disabled={!effectiveReserveId} className="w-full rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Guardar movimiento</button>
        </form>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Reservas</h2>
          {reserveRows.length === 0 && <p className="text-sm text-muted-foreground">No hay reservas.</p>}
          {reserveRows.map(({ reserve, available, progress }) => (
            <button key={reserve.id} onClick={() => setSelectedReserveId(reserve.id)} className={`w-full rounded-lg border p-4 text-left ${effectiveReserveId === reserve.id ? 'border-primary bg-primary/5' : 'border-border'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{reserve.name}</p>
                  <p className="text-xs text-muted-foreground">{formatCLP(available)} apartado de {formatCLP(reserve.target_amount)} {reserve.due_date ? `· vence ${reserve.due_date}` : ''}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-amber-400">{progress}%</span>
                  <span onClick={(e) => { e.stopPropagation(); void removeReserve(reserve.id) }} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</span>
                </div>
              </div>
              <div className="mt-3 h-2 w-full rounded-full bg-muted"><div className="h-2 rounded-full bg-amber-500" style={{ width: `${progress}%` }} /></div>
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-3">Movimientos de reserva</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="border-b border-border text-left text-muted-foreground">
                <tr><th className="px-3 py-2 font-medium">Fecha</th><th className="px-3 py-2 font-medium">Tipo</th><th className="px-3 py-2 font-medium">Nota</th><th className="px-3 py-2 font-medium">Monto</th><th className="px-3 py-2"></th></tr>
              </thead>
              <tbody>
                {selectedMovs.map((m) => (
                  <tr key={m.id} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2 text-muted-foreground">{m.date}</td>
                    <td className="px-3 py-2">{m.type === 'fund' ? <span className="text-amber-400">Aporte</span> : <span className="text-sky-400">Liberación</span>}</td>
                    <td className="px-3 py-2 text-muted-foreground">{m.note ?? '-'}</td>
                    <td className="px-3 py-2 font-medium">{formatCLP(m.amount)}</td>
                    <td className="px-3 py-2 text-right"><button onClick={() => void removeReserveMovement(m.id)} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</button></td>
                  </tr>
                ))}
                {selectedMovs.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">Sin movimientos para esta reserva.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
