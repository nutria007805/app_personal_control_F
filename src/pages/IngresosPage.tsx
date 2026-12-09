import { useEffect, useMemo, useState } from 'react'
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

export function IngresosPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [month, setMonth] = useState(monthNow())
  const [generating, setGenerating] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const incomes = useLiveQuery(
    async () => {
      if (!userId) return []
      const rows = await db.incomes.where('user_id').equals(userId).filter((i) => !i.deleted_at && i.date.startsWith(month)).sortBy('date')
      return rows
    },
    [userId, month],
    [] as Income[],
  )

  useEffect(() => { setMessage(null) }, [month])

  const totals = useMemo(() => {
    const expected = incomes.reduce((s, i) => s + (i.expected_amount ?? 0), 0)
    const confirmed = incomes.filter((i) => i.status === 'confirmed').reduce((s, i) => s + (i.actual_amount ?? i.expected_amount ?? 0), 0)
    const pending = incomes.filter((i) => i.status === 'expected').length
    return { expected, confirmed, pending }
  }, [incomes])

  async function generate2027() {
    if (!userId) return
    setGenerating(true)
    setMessage(null)
    try {
      const existing = await db.incomes.where('user_id').equals(userId).filter((i) => !i.deleted_at && i.date.startsWith('2027-')).count()
      if (existing > 0) {
        setMessage('Ya existen ingresos 2027. No se duplicaron.')
        return
      }
      const items = generateWeekendIncomes2027(userId)
      for (const item of items) {
        await localRepo.createIncome(item)
      }
      setMessage(`Se generaron ${items.length} ingresos de sábados y domingos para 2027.`)
      setMonth('2027-01')
    } finally {
      setGenerating(false)
    }
  }

  async function confirmIncome(income: Income) {
    await localRepo.updateIncome(income.id, {
      status: 'confirmed',
      actual_amount: income.actual_amount ?? income.expected_amount,
    })
  }

  async function markExpected(income: Income) {
    await localRepo.updateIncome(income.id, { status: 'expected' })
  }

  async function cancelIncome(income: Income) {
    await localRepo.updateIncome(income.id, { status: 'cancelled' })
  }

  async function changeActual(income: Income, raw: string) {
    const value = parseCLPInput(raw)
    await localRepo.updateIncome(income.id, { actual_amount: value })
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ingresos</h1>
          <p className="text-sm text-muted-foreground">Confirma ingresos reales. Los esperados no se suman al saldo hasta confirmarlos.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
          />
          <button
            onClick={() => void generate2027()}
            disabled={generating || !userId}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {generating ? 'Generando...' : 'Generar sáb/dom 2027'}
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <MiniStat label="Esperado (mes)" value={formatCLP(totals.expected)} />
        <MiniStat label="Confirmado (mes)" value={formatCLP(totals.confirmed)} tone="emerald" />
        <MiniStat label="Pendientes" value={String(totals.pending)} tone="amber" />
      </section>

      {message && <p className="text-sm text-emerald-400">{message}</p>}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Día</th>
              <th className="px-4 py-3 font-medium">Esperado</th>
              <th className="px-4 py-3 font-medium">Real recibido</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {incomes.map((income) => {
              const d = new Date(income.date + 'T00:00:00')
              const dayName = d.toLocaleDateString('es-CL', { weekday: 'long' })
              return (
                <tr key={income.id} className="border-b border-border/50 last:border-0">
                  <td className="px-4 py-3">{income.date}</td>
                  <td className="px-4 py-3 capitalize text-muted-foreground">{dayName}</td>
                  <td className="px-4 py-3">{formatCLP(income.expected_amount)}</td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      defaultValue={income.actual_amount ?? income.expected_amount}
                      onBlur={(e) => void changeActual(income, e.target.value)}
                      className="w-32 rounded-md border border-input bg-background px-2 py-1 text-sm"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={income.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => void confirmIncome(income)} className="rounded-md bg-emerald-600/20 px-2 py-1 text-xs text-emerald-300 hover:bg-emerald-600/30">Confirmar</button>
                      <button onClick={() => void markExpected(income)} className="rounded-md bg-amber-600/20 px-2 py-1 text-xs text-amber-300 hover:bg-amber-600/30">Pendiente</button>
                      <button onClick={() => void cancelIncome(income)} className="rounded-md bg-rose-600/20 px-2 py-1 text-xs text-rose-300 hover:bg-rose-600/30">Cancelar</button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {incomes.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  No hay ingresos en este mes. Usa "Generar sáb/dom 2027" o cambia el mes.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function MiniStat({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'emerald' | 'amber' }) {
  const toneClass = tone === 'emerald' ? 'text-emerald-400' : tone === 'amber' ? 'text-amber-400' : 'text-foreground'
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-2 text-xl font-semibold ${toneClass}`}>{value}</p>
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
