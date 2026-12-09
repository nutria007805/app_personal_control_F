import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/database/db'
import { localRepo } from '@/database/localRepo'
import { clearDoneOutbox, getPendingOutbox, markOutboxDone, markOutboxError } from '@/offline/outbox'

const userId = '11111111-1111-1111-1111-111111111111'

describe('outbox + localRepo (offline-first)', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('crear gasto guarda local y encola outbox pendiente', async () => {
    const expense = await localRepo.createExpense({
      user_id: userId,
      account_id: null,
      category_id: null,
      reserve_id: null,
      amount: 2500,
      date: '2027-03-01',
      description: 'Pan',
      note: null,
      is_reserve_payment: false,
    })

    const stored = await db.expenses.get(expense.id)
    expect(stored?.amount).toBe(2500)
    expect(stored?.version).toBe(1)

    const pending = await getPendingOutbox()
    expect(pending.length).toBe(1)
    expect(pending[0].table).toBe('expenses')
    expect(pending[0].operation).toBe('upsert')
    expect(pending[0].record_id).toBe(expense.id)
    expect(pending[0].status).toBe('pending')
  })

  it('editar incrementa version y encola otra operación', async () => {
    const expense = await localRepo.createExpense({
      user_id: userId,
      account_id: null,
      category_id: null,
      reserve_id: null,
      amount: 2500,
      date: '2027-03-01',
      description: 'Pan',
      note: null,
      is_reserve_payment: false,
    })

    await localRepo.updateExpense(expense.id, { amount: 3000, description: 'Pan y leche' })
    const stored = await db.expenses.get(expense.id)
    expect(stored?.amount).toBe(3000)
    expect(stored?.version).toBe(2)

    const pending = await getPendingOutbox()
    expect(pending.length).toBe(2)
    expect(pending[1].base_version).toBe(1)
  })

  it('borrado lógico marca deleted_at y encola delete', async () => {
    const expense = await localRepo.createExpense({
      user_id: userId,
      account_id: null,
      category_id: null,
      reserve_id: null,
      amount: 2500,
      date: '2027-03-01',
      description: 'Pan',
      note: null,
      is_reserve_payment: false,
    })
    await localRepo.deleteExpense(expense.id)

    const stored = await db.expenses.get(expense.id)
    expect(stored?.deleted_at).not.toBeNull()

    const pending = await getPendingOutbox()
    const last = pending[pending.length - 1]
    expect(last.operation).toBe('delete')
  })

  it('markOutboxDone + clearDoneOutbox limpia completados', async () => {
    await localRepo.createExpense({
      user_id: userId, account_id: null, category_id: null, reserve_id: null,
      amount: 1000, date: '2027-03-01', description: 'Test', note: null, is_reserve_payment: false,
    })
    const [item] = await getPendingOutbox()
    await markOutboxDone(item.id)
    const cleared = await clearDoneOutbox()
    expect(cleared).toBe(1)
    const pending = await getPendingOutbox()
    expect(pending.length).toBe(0)
  })

  it('markOutboxError incrementa attempts y conserva el item', async () => {
    await localRepo.createExpense({
      user_id: userId, account_id: null, category_id: null, reserve_id: null,
      amount: 1000, date: '2027-03-01', description: 'Test', note: null, is_reserve_payment: false,
    })
    const [item] = await getPendingOutbox()
    await markOutboxError(item.id, 'fallo de red')
    const updated = await db.outbox.get(item.id)
    expect(updated?.status).toBe('error')
    expect(updated?.attempts).toBe(1)
    expect(updated?.last_error).toContain('red')
  })
})
