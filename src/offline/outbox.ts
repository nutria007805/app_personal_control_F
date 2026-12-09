import { db } from '@/database/db'
import { nowIso } from '@/utils/dates'
import { newId } from '@/utils/id'
import type { OutboxItem, SyncOperationType, TableName } from '@/types/domain'

export async function enqueueOutbox(params: {
  table: TableName
  record_id: string
  operation: SyncOperationType
  payload: unknown
  base_version: number
}): Promise<OutboxItem> {
  const now = nowIso()
  const item: OutboxItem = {
    id: newId(),
    table: params.table,
    record_id: params.record_id,
    operation: params.operation,
    payload: params.payload,
    base_version: params.base_version,
    status: 'pending',
    attempts: 0,
    last_error: null,
    created_at: now,
    updated_at: now,
  }
  await db.outbox.add(item)
  return item
}

export async function getPendingOutbox(limit = 50): Promise<OutboxItem[]> {
  const items = await db.outbox.where('status').anyOf(['pending', 'error']).sortBy('created_at')
  return items.slice(0, limit)
}

export async function markOutboxSyncing(id: string): Promise<void> {
  await db.outbox.update(id, { status: 'syncing', updated_at: nowIso() })
}

export async function markOutboxDone(id: string): Promise<void> {
  await db.outbox.update(id, { status: 'done', updated_at: nowIso(), last_error: null })
}

export async function markOutboxError(id: string, error: string): Promise<void> {
  const item = await db.outbox.get(id)
  await db.outbox.update(id, {
    status: 'error',
    attempts: (item?.attempts ?? 0) + 1,
    last_error: error,
    updated_at: nowIso(),
  })
}

export async function clearDoneOutbox(): Promise<number> {
  const done = await db.outbox.where('status').equals('done').toArray()
  await db.outbox.bulkDelete(done.map((d) => d.id))
  return done.length
}
