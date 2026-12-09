import { describe, expect, it } from 'vitest'
import { computeBalance } from '@/services/finance/balance'
import type { Income, ReserveMovement, SavingsMovement } from '@/types/domain'

const base = {
  created_at: '2027-01-01T00:00:00.000Z',
  updated_at: '2027-01-01T00:00:00.000Z',
  version: 1,
  deleted_at: null,
}

describe('ahorros y reservas (cálculo)', () => {
  it('aporte a ahorro reduce saldo real pero aumenta ahorrado (no es gasto)', () => {
    const incomes: Income[] = [
      { ...base, id: 'i1', user_id: 'u1', account_id: null, category_id: null, expected_amount: 50000, actual_amount: 50000, date: '2027-01-02', status: 'confirmed', source: 'salary', note: null },
    ]
    const savings: SavingsMovement[] = [
      { ...base, id: 's1', user_id: 'u1', goal_id: 'g1', account_id: null, type: 'deposit', amount: 10000, date: '2027-01-02', note: null },
      { ...base, id: 's2', user_id: 'u1', goal_id: 'g1', account_id: null, type: 'withdrawal', amount: 2000, date: '2027-01-03', note: null },
    ]
    const r = computeBalance({ incomes, expenses: [], savingsMovements: savings, reserveMovements: [] })
    expect(r.savedMoney).toBe(8000)
    expect(r.realBalance).toBe(42000) // 50000 - 10000 + 2000
    expect(r.expensesTotal).toBe(0)
  })

  it('reserva aparta dinero (reduce libre) pero no es gasto pagado', () => {
    const incomes: Income[] = [
      { ...base, id: 'i1', user_id: 'u1', account_id: null, category_id: null, expected_amount: 50000, actual_amount: 50000, date: '2027-01-02', status: 'confirmed', source: 'salary', note: null },
    ]
    const reserves: ReserveMovement[] = [
      { ...base, id: 'r1', user_id: 'u1', reserve_id: 'res1', type: 'fund', amount: 15000, date: '2027-01-02', note: null },
      { ...base, id: 'r2', user_id: 'u1', reserve_id: 'res1', type: 'release', amount: 5000, date: '2027-01-03', note: null },
    ]
    const r = computeBalance({ incomes, expenses: [], savingsMovements: [], reserveMovements: reserves })
    expect(r.reservedMoney).toBe(10000)
    expect(r.realBalance).toBe(40000) // 50000 - 15000 + 5000
    expect(r.freeMoney).toBe(30000)   // real - reservado
    expect(r.expensesTotal).toBe(0)
  })
})
