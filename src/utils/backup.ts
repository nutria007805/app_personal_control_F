import type { TableName } from '@/types/domain'

export const BACKUP_TABLES: TableName[] = [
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

export interface BackupPayload {
  app: 'mi-finanzas'
  version: 1
  exported_at: string
  user_id: string | null
  tables: Record<string, unknown[]>
}

export function validateBackupPayload(payload: unknown): { ok: true; data: BackupPayload } | { ok: false; error: string } {
  if (!payload || typeof payload !== 'object') return { ok: false, error: 'El archivo no es un JSON válido.' }
  const p = payload as Partial<BackupPayload>
  if (p.app !== 'mi-finanzas') return { ok: false, error: 'El archivo no parece ser un respaldo válido de Mi Finanzas.' }
  if (p.version !== 1) return { ok: false, error: 'Versión de respaldo no soportada.' }
  if (!p.tables || typeof p.tables !== 'object') return { ok: false, error: 'Respaldo sin tablas.' }

  const tableNames = Object.keys(p.tables)
  const unknown = tableNames.filter((t) => !BACKUP_TABLES.includes(t as TableName))
  if (unknown.length > 0) return { ok: false, error: `Respaldo contiene tablas desconocidas: ${unknown.join(', ')}` }

  for (const t of BACKUP_TABLES) {
    const rows = (p.tables as Record<string, unknown>)[t]
    if (rows !== undefined && !Array.isArray(rows)) return { ok: false, error: `La tabla ${t} no tiene formato válido.` }
  }

  return { ok: true, data: p as BackupPayload }
}
