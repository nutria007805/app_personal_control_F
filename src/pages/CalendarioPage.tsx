import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { localRepo } from '@/database/localRepo'
import { generateWeekendIncomes2027 } from '@/services/finance/incomeSchedule'
import { formatCLP, parseCLPInput } from '@/utils/money'
import type { Income } from '@/types/domain'

function monthNow() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function daysInMonth(month: string) {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

function firstWeekdayMondayBased(month: string) {
  const [y, m] = month.split('-').map(Number)
  const day = new Date(y, m - 1, 1).getDay() // 0 dom .. 6 sab
  return (day + 6) % 7 // 0 lunes .. 6 domingo
}

export function CalendarioPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [month, setMonth] = useState(monthNow())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)

  const incomes = useLiveQuery(
    async () => userId ? db.incomes.where('user_id').equals(userId).filter(i => !i.deleted_at && i.date.startsWith(month)).toArray() : [],
    [userId, month], [] as Income[]
  )

  const incomesByDate = useMemo(() => {
    const map = new Map<string, Income[]>()
    for (const inc of incomes) {
      const arr = map.get(inc.date) ?? []
      arr.push(inc)
      map.set(inc.date, arr)
    }
    return map
  }, [incomes])

  const selectedIncomes = selectedDate ? (incomesByDate.get(selectedDate) ?? []) : []

  const cells = useMemo(() => {
    const total = daysInMonth(month)
    const offset = firstWeekdayMondayBased(month)
    const out: Array<{ date: string | null; day?: number }> = []
    for (let i = 0; i < offset; i++) out.push({ date: null })
    for (let day = 1; day <= total; day++) {
      const dd = String(day).padStart(2, '0')
      out.push({ date: `${month}-${dd}`, day })
    }
    while (out.length % 7 !== 0) out.push({ date: null })
    return out
  }, [month])

  async function generate2027() {
    if (!userId) return
    setGenerating(true); setMsg(null)
    try {
      const existing = await db.incomes.where('user_id').equals(userId).filter((i) => !i.deleted_at && i.date.startsWith('2027-')).count()
      if (existing > 0) { setMsg('Ya existen ingresos 2027. No se duplicaron.'); return }
      const items = generateWeekendIncomes2027(userId)
      for (const item of items) await localRepo.createIncome(item)
      setMsg(`Se generaron ${items.length} ingresos de sábados y domingos para 2027.`)
      setMonth('2027-01')
    } finally { setGenerating(false) }
  }

  async function confirmIncome(income: Income) {
    await localRepo.updateIncome(income.id, { status: 'confirmed', actual_amount: income.actual_amount ?? income.expected_amount })
  }
  async function markExpected(income: Income) { await localRepo.updateIncome(income.id, { status: 'expected' }) }
  async function cancelIncome(income: Income) { await localRepo.updateIncome(income.id, { status: 'cancelled' }) }
  async function changeActual(income: Income, raw: string) { await localRepo.updateIncome(income.id, { actual_amount: parseCLPInput(raw) }) }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Calendario</h1>
          <p className="text-sm text-muted-foreground">Vista mensual de ingresos (sábados/domingos 2027 y otros). Los esperados no suman hasta confirmarse.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <button onClick={() => void generate2027()} disabled={generating || !userId} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
            {generating ? 'Generando...' : 'Generar sáb/dom 2027'}
          </button>
        </div>
      </header>

      {msg && <p className="text-sm text-emerald-400">{msg}</p>}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4 lg:col-span-2">
          <div className="grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground mb-2">
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {cells.map((cell, idx) => {
              if (!cell.date) return <div key={`e-${idx}`} className="min-h-[84px] rounded-lg bg-muted/20" />
              const dayIncomes = incomesByDate.get(cell.date) ?? []
              const hasConfirmed = dayIncomes.some(i => i.status === 'confirmed')
              const hasExpected = dayIncomes.some(i => i.status === 'expected')
              const hasCancelled = dayIncomes.some(i => i.status === 'cancelled')
              const isSelected = selectedDate === cell.date
              return (
                <button
                  key={cell.date}
                  onClick={() => setSelectedDate(cell.date)}
                  className={`min-h-[84px] rounded-lg border p-2 text-left align-top transition-colors ${isSelected ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent/40'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{cell.day}</span>
                    <div className="flex gap-1">
                      {hasConfirmed && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
                      {hasExpected && <span className="h-2 w-2 rounded-full bg-amber-400" />}
                      {hasCancelled && <span className="h-2 w-2 rounded-full bg-rose-400" />}
                    </div>
                  </div>
                  <div className="mt-2 space-y-1">
                    {dayIncomes.slice(0, 2).map((inc) => (
                      <div key={inc.id} className={`truncate rounded px-1 py-0.5 text-[10px] ${inc.status === 'confirmed' ? 'bg-emerald-500/15 text-emerald-300' : inc.status === 'cancelled' ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-300'}`}>
                        {formatCLP(inc.actual_amount ?? inc.expected_amount)}
                      </div>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-400" /> Pendiente</span>
            <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Confirmado</span>
            <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-rose-400" /> Cancelado</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">Detalle del día</h2>
          {!selectedDate && <p className="mt-3 text-sm text-muted-foreground">Selecciona un día en el calendario.</p>}
          {selectedDate && (
            <div className="mt-3 space-y-4">
              <p className="text-sm text-muted-foreground">{selectedDate}</p>
              {selectedIncomes.length === 0 && <p className="text-sm text-muted-foreground">No hay ingresos registrados para este día.</p>}
              {selectedIncomes.map((income) => (
                <div key={income.id} className="rounded-lg border border-border p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">Ingreso</span>
                    <StatusPill status={income.status} />
                  </div>
                  <div className="text-sm text-muted-foreground">Esperado: <span className="text-foreground">{formatCLP(income.expected_amount)}</span></div>
                  <div>
                    <label className="mb-1 block text-xs text-muted-foreground">Monto real</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      defaultValue={income.actual_amount ?? income.expected_amount}
                      onBlur={(e) => void changeActual(income, e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => void confirmIncome(income)} className="rounded-md bg-emerald-600/20 px-2 py-1 text-xs text-emerald-300">Confirmar</button>
                    <button onClick={() => void markExpected(income)} className="rounded-md bg-amber-600/20 px-2 py-1 text-xs text-amber-300">Pendiente</button>
                    <button onClick={() => void cancelIncome(income)} className="rounded-md bg-rose-600/20 px-2 py-1 text-xs text-rose-300">Cancelar</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatusPill({ status }: { status: Income['status'] }) {
  const map = {
    expected: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    confirmed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  } as const
  const label = { expected: 'Pendiente', confirmed: 'Confirmado', cancelled: 'Cancelado' }[status]
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${map[status]}`}>{label}</span>
}
