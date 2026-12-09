import { describe, expect, it } from 'vitest'
import { computeBalance } from '@/services/finance/balance'
import type { Expense, Income, ReserveMovement, SavingsMovement } from '@/types/domain'

const base = {
  created_at: '2027-01-01T00:00:00.000Z',
  updated_at: '2027-01-01T00:00:00.000Z',
  version: 1,
  deleted_at: null,
}

describe('computeBalance', () => {
  it('cuenta solo ingresos confirmados y calcula saldo real/libre', () => {
    const incomes: Income[] = [
      { ...base, id: 'i1', user_id: 'u1', account_id: null, category_id: null, expected_amount: 30000, actual_amount: 30000, date: '2027-01-02', status: 'confirmed', source: 'salary', note: null },
      { ...base, id: 'i2', user_id: 'u1', account_id: null, category_id: null, expected_amount: 25000, actual_amount: null, date: '2027-01-03', status: 'expected', source: 'salary', note: null },
    ]
    const expenses: Expense[] = [
      { ...base, id: 'e1', user_id: 'u1', account_id: null, category_id: null, reserve_id: null, amount: 5000, date: '2027-01-02', description: 'Comida', note: null, is_reserve_payment: false },
    ]
    const savingsMovements: SavingsMovement[] = [
      { ...base, id: 's1', user_id: 'u1', goal_id: 'g1', account_id: null, type: 'deposit', amount: 10000, date: '2027-01-02', note: null },
    ]
    const reserveMovements: ReserveMovement[] = [
      { ...base, id: 'r1', user_id: 'u1', reserve_id: 'res1', type: 'fund', amount: 8000, date: '2027-01-02', note: null },
    ]

    const r = computeBalance({ incomes, expenses, savingsMovements, reserveMovements })
    expect(r.confirmedIncome).toBe(30000)
    expect(r.expensesTotal).toBe(5000)
    expect(r.savedMoney).toBe(10000)
    expect(r.reservedMoney).toBe(8000)
    expect(r.realBalance).toBe(7000) // 30000 - 5000 - 10000 - 8000
    expect(r.freeMoney).toBe(-1000)   // real - reserved
  })

  it('no cuenta eliminados', () => {
    const incomes: Income[] = [
      { ...base, id: 'i1', user_id: 'u1', account_id: null, category_id: null, expected_amount: 30000, actual_amount: 30000, date: '2027-01-02', status: 'confirmed', source: 'salary', note: null, deleted_at: '2027-01-03T00:00:00Z' },
    ]
    const r = computeBalance({ incomes, expenses: [], savingsMovements: [], reserveMovements: [] })
    expect(r.confirmedIncome).toBe(0)
    expect(r.realBalance).toBe(0)
  })
})
