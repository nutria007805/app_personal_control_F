import { db } from '@/database/db'
import { supabase, isSupabaseConfigured } from '@/services/supabase/client'
import { clearDoneOutbox, getPendingOutbox, markOutboxDone, markOutboxError, markOutboxSyncing } from '@/offline/outbox'
import { setSyncState } from '@/services/sync/syncState'
import { hasVersionConflict, nextVersion } from '@/services/sync/conflict'
import { nowIso } from '@/utils/dates'
import { newId } from '@/utils/id'
import type { OutboxItem, TableName } from '@/types/domain'

const SYNC_TABLES: TableName[] = [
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

let syncing = false

export async function getPendingCount(): Promise<number> {
  const items = await db.outbox.where('status').anyOf(['pending', 'error', 'syncing']).count()
  return items
}

async function refreshPendingState() {
  // Si la app se cerró a mitad de sync, liberar items "syncing"
  await db.outbox.where('status').equals('syncing').modify({ status: 'pending', updated_at: nowIso() })
  const pendingCount = await getPendingCount()
  setSyncState({
    pendingCount,
    status: navigator.onLine ? (pendingCount > 0 ? 'pending' : 'synced') : 'offline',
  })
}

async function getLastPull(table: TableName): Promise<string | null> {
  const meta = await db.sync_meta.get(`last_pull:${table}`)
  return meta?.value ?? null
}

async function setLastPull(table: TableName, value: string): Promise<void> {
  await db.sync_meta.put({ key: `last_pull:${table}`, value, updated_at: nowIso() })
}

function isConflictError(message: string): boolean {
  return /conflict|version/i.test(message)
}

async function recordConflict(item: OutboxItem, remotePayload: unknown, reason: string) {
  await db.conflicts.add({
    id: newId(),
    table: item.table,
    record_id: item.record_id,
    local_payload: item.payload,
    remote_payload: remotePayload,
    reason,
    resolved: false,
    created_at: nowIso(),
  })
}

function keyColumn(table: TableName): string {
  return table === 'profiles' ? 'user_id' : 'id'
}

async function pushItem(item: OutboxItem): Promise<void> {
  await markOutboxSyncing(item.id)
  const payload = item.payload as Record<string, unknown>
  const k = keyColumn(item.table)

  if (item.operation === 'delete') {
    // borrado lógico: upsert del payload con deleted_at
    const { data: remote } = await supabase.from(item.table).select(`${k},version`).eq(k, item.record_id).maybeSingle()
    const remoteVersion = (remote as { version?: number } | null)?.version ?? 0
    if (remote && hasVersionConflict(item.base_version, remoteVersion)) {
      await recordConflict(item, remote, 'Conflicto de versión al borrar')
      throw new Error(`Conflicto de versión en ${item.table}:${item.record_id}`)
    }
    const next = { ...payload, version: nextVersion(item.base_version ?? 0), updated_at: nowIso() }
    const { error } = await supabase.from(item.table).upsert(next, { onConflict: k })
    if (error) throw error
    await markOutboxDone(item.id)
    return
  }

  // upsert con control optimista de versión
  const { data: remote, error: readErr } = await supabase
    .from(item.table)
    .select('*')
    .eq(k, item.record_id)
    .maybeSingle()
  if (readErr) throw readErr

  const remoteVersion = (remote as { version?: number } | null)?.version ?? null
  if (hasVersionConflict(item.base_version, remoteVersion)) {
    await recordConflict(item, remote, 'Conflicto de versión: el registro cambió en otro dispositivo')
    throw new Error(`Conflicto de versión en ${item.table}:${item.record_id}`)
  }

  const next = { ...payload, version: nextVersion(item.base_version ?? 0), updated_at: nowIso() }
  const { error } = await supabase.from(item.table).upsert(next, { onConflict: k })
  if (error) throw error
  await markOutboxDone(item.id)
}

async function pushOutbox(): Promise<void> {
  const items = await getPendingOutbox(100)
  for (const item of items) {
    try {
      await pushItem(item)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido al sincronizar'
      await markOutboxError(item.id, message)
      if (isConflictError(message)) {
        // continuar con los demás; el conflicto queda registrado
        continue
      }
      // error de red/otro: detener push para reintentar luego
      throw err
    }
  }
  await clearDoneOutbox()
}

async function pullTable(table: TableName): Promise<void> {
  const lastPull = await getLastPull(table)
  let query = supabase.from(table).select('*').order('updated_at', { ascending: true }).limit(500)
  if (lastPull) query = query.gt('updated_at', lastPull)
  const { data, error } = await query
  if (error) throw error
  const rows = (data ?? []) as Array<Record<string, unknown>>
  if (rows.length === 0) return

  const tableRef = db.table(table)
  await db.transaction('rw', tableRef, db.outbox, db.conflicts, async () => {
    for (const row of rows) {
      const id = String(row.id ?? row.user_id)
      const local = await tableRef.get(id) as Record<string, unknown> | undefined
      const hasPending = await db.outbox.where('record_id').equals(id).filter((o) => o.status !== 'done').first()

      if (!local) {
        await tableRef.put(row)
        continue
      }

      const localVersion = Number(local.version ?? 0)
      const remoteVersion = Number(row.version ?? 0)

      if (hasPending && remoteVersion !== localVersion) {
        await db.conflicts.add({
          id: newId(),
          table,
          record_id: id,
          local_payload: local,
          remote_payload: row,
          reason: 'Cambio remoto recibido mientras había cambios locales pendientes',
          resolved: false,
          created_at: nowIso(),
        })
        // No sobrescribimos local para no perder cambios del usuario.
        continue
      }

      if (remoteVersion >= localVersion) {
        await tableRef.put(row)
      }
    }
  })

  const last = rows[rows.length - 1]
  const cursor = String(last.updated_at ?? nowIso())
  await setLastPull(table, cursor)
}

async function pullAll(): Promise<void> {
  for (const table of SYNC_TABLES) {
    await pullTable(table)
  }
}

export async function syncNow(reason = 'manual'): Promise<void> {
  if (syncing) return
  if (!navigator.onLine) {
    setSyncState({ status: 'offline', lastError: null })
    await refreshPendingState()
    return
  }
  if (!isSupabaseConfigured) {
    setSyncState({ status: 'pending', lastError: 'Supabase no configurado (.env.local)' })
    await refreshPendingState()
    return
  }

  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) {
    const pendingCount = await getPendingCount()
    setSyncState({
      status: navigator.onLine ? (pendingCount > 0 ? 'pending' : 'synced') : 'offline',
      pendingCount,
      lastError: null,
    })
    return
  }

  syncing = true
  setSyncState({ status: 'syncing', lastError: null })
  try {
    await pushOutbox()
    await pullAll()
    const pendingCount = await getPendingCount()
    setSyncState({
      status: pendingCount > 0 ? 'pending' : 'synced',
      pendingCount,
      lastSyncAt: nowIso(),
      lastError: null,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error de sincronización'
    const pendingCount = await getPendingCount()
    setSyncState({ status: 'error', pendingCount, lastError: message })
    console.error('[sync] error', reason, err)
  } finally {
    syncing = false
  }
}

export function startSyncEngine(): () => void {
  const onOnline = () => { void syncNow('online') }
  const onOffline = () => { void refreshPendingState().then(() => setSyncState({ status: 'offline' })) }
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  void refreshPendingState()
  void syncNow('startup')
  const interval = window.setInterval(() => { void syncNow('interval') }, 60000)
  return () => {
    window.removeEventListener('online', onOnline)
    window.removeEventListener('offline', onOffline)
    window.clearInterval(interval)
  }
}
