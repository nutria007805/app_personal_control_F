import { useRef, useState } from 'react'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { downloadBlob, toCsv } from '@/utils/download'
import { nowIso } from '@/utils/dates'
import type { TableName } from '@/types/domain'

const TABLES: TableName[] = [
  'profiles',
  'accounts',
  'categories',
  'incomes',
  'expenses',
  'budgets',
  'savings_goals',
  'savings_movements',
  'reserves',
  'reserve_movements',
  'pets',
  'pet_food_purchases',
]

interface BackupPayload {
  app: 'mi-finanzas'
  version: 1
  exported_at: string
  user_id: string | null
  tables: Record<string, unknown[]>
}

export function RespaldoPage() {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function exportJson() {
    setErr(null); setMsg(null); setBusy(true)
    try {
      const tables: Record<string, unknown[]> = {}
      for (const t of TABLES) {
        const rows = await db.table(t).toArray()
        tables[t] = userId ? rows.filter((r: any) => r.user_id === userId || t === 'profiles') : rows
      }
      const payload: BackupPayload = { app: 'mi-finanzas', version: 1, exported_at: nowIso(), user_id: userId, tables }
      const name = `mi-finanzas-respaldo-${new Date().toISOString().slice(0, 10)}.json`
      downloadBlob(name, JSON.stringify(payload, null, 2), 'application/json')
      setMsg('Respaldo JSON exportado.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error al exportar JSON')
    } finally { setBusy(false) }
  }

  async function exportExpensesCsv() {
    setErr(null); setMsg(null)
    const expenses = await db.expenses.toArray()
    const rows = (userId ? expenses.filter((e: any) => e.user_id === userId) : expenses)
      .filter((e: any) => !e.deleted_at)
      .map((e: any) => ({
        fecha: e.date,
        descripcion: e.description,
        monto_clp: e.amount,
        categoria_id: e.category_id ?? '',
        cuenta_id: e.account_id ?? '',
        nota: e.note ?? '',
      }))
    downloadBlob(`gastos-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv;charset=utf-8')
    setMsg('CSV de gastos exportado.')
  }

  async function exportIncomesCsv() {
    setErr(null); setMsg(null)
    const incomes = await db.incomes.toArray()
    const rows = (userId ? incomes.filter((i: any) => i.user_id === userId) : incomes)
      .filter((i: any) => !i.deleted_at)
      .map((i: any) => ({
        fecha: i.date,
        estado: i.status,
        esperado_clp: i.expected_amount,
        real_clp: i.actual_amount ?? '',
        nota: i.note ?? '',
      }))
    downloadBlob(`ingresos-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv;charset=utf-8')
    setMsg('CSV de ingresos exportado.')
  }

  async function onImportFile(file: File) {
    setErr(null); setMsg(null)
    const text = await file.text()
    let payload: BackupPayload
    try {
      payload = JSON.parse(text)
    } catch {
      setErr('El archivo no es un JSON válido.')
      return
    }

    if (payload.app !== 'mi-finanzas' || !payload.tables || typeof payload.tables !== 'object') {
      setErr('El archivo no parece ser un respaldo válido de Mi Finanzas.')
      return
    }

    const tableNames = Object.keys(payload.tables)
    const unknown = tableNames.filter((t) => !TABLES.includes(t as TableName))
    if (unknown.length > 0) {
      setErr(`Respaldo contiene tablas desconocidas: ${unknown.join(', ')}`)
      return
    }

    const counts = TABLES.map((t) => `${t}: ${(payload.tables[t] ?? []).length}`).join(', ')
    const ok = confirm(
      `Vas a restaurar un respaldo (${payload.exported_at ?? 'sin fecha'}).\n\n` +
      `Esto combinará/sobrescribirá registros por ID en la base local.\n` +
      `Se recomienda exportar un respaldo actual antes de continuar.\n\n` +
      `Tablas: ${counts}\n\n¿Continuar?`
    )
    if (!ok) return

    setBusy(true)
    try {
      await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
        for (const t of TABLES) {
          const rows = (payload.tables[t] ?? []) as any[]
          if (rows.length > 0) {
            await db.table(t).bulkPut(rows)
          }
        }
      })
      setMsg('Respaldo restaurado en la base local. Los cambios se sincronizarán cuando corresponda.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error al restaurar respaldo')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Respaldo y restauración</h1>
        <p className="text-sm text-muted-foreground">Exporta o importa tus datos. La restauración pide confirmación y no borra sin avisar.</p>
      </header>

      {err && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{err}</p>}
      {msg && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{msg}</p>}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Exportar</h2>
          <p className="text-sm text-muted-foreground">Descarga una copia de tus datos locales.</p>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} onClick={() => void exportJson()} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
              Exportar JSON completo
            </button>
            <button disabled={busy} onClick={() => void exportExpensesCsv()} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent disabled:opacity-50">
              Exportar gastos CSV
            </button>
            <button disabled={busy} onClick={() => void exportIncomesCsv()} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent disabled:opacity-50">
              Exportar ingresos CSV
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Recomendado: guarda el JSON en un lugar seguro (disco o nube personal).</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Restaurar JSON</h2>
          <p className="text-sm text-muted-foreground">
            Importa un respaldo JSON de Mi Finanzas. Se validará el formato y se pedirá confirmación antes de aplicar cambios.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void onImportFile(f)
            }}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:text-foreground"
          />
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            Advertencia: restaurar combina registros por ID. No uses respaldos desconocidos. Exporta un JSON actual antes de restaurar.
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold mb-2">Notas</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>La exportación JSON incluye las tablas principales (cuentas, categorías, ingresos, gastos, presupuestos, ahorros, reservas, mascotas).</li>
          <li>La importación actual restaura en la base local (IndexedDB). Luego el motor de sync intentará sincronizar según corresponda.</li>
          <li>Para máxima seguridad, mantén también respaldos periódicos del proyecto/código en GitHub (ya lo tienes).</li>
        </ul>
      </section>
    </div>
  )
}
