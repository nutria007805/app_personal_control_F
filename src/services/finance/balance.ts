import type { Expense, Income, ReserveMovement, SavingsMovement } from '@/types/domain'

export interface BalanceSummary {
  confirmedIncome: number
  expensesTotal: number
  savingsNet: number
  reservesNet: number
  realBalance: number
  reservedMoney: number
  savedMoney: number
  freeMoney: number
}

export function computeBalance(params: {
  incomes: Income[]
  expenses: Expense[]
  savingsMovements: SavingsMovement[]
  reserveMovements: ReserveMovement[]
}): BalanceSummary {
  const confirmedIncome = params.incomes
    .filter((i) => !i.deleted_at && i.status === 'confirmed')
    .reduce((sum, i) => sum + (i.actual_amount ?? i.expected_amount ?? 0), 0)

  const expensesTotal = params.expenses
    .filter((e) => !e.deleted_at)
    .reduce((sum, e) => sum + e.amount, 0)

  const savingsDeposits = params.savingsMovements
    .filter((m) => !m.deleted_at && m.type === 'deposit')
    .reduce((sum, m) => sum + m.amount, 0)
  const savingsWithdrawals = params.savingsMovements
    .filter((m) => !m.deleted_at && m.type === 'withdrawal')
    .reduce((sum, m) => sum + m.amount, 0)
  const savingsNet = savingsDeposits - savingsWithdrawals

  const reservesFunded = params.reserveMovements
    .filter((m) => !m.deleted_at && m.type === 'fund')
    .reduce((sum, m) => sum + m.amount, 0)
  const reservesReleased = params.reserveMovements
    .filter((m) => !m.deleted_at && m.type === 'release')
    .reduce((sum, m) => sum + m.amount, 0)
  const reservesNet = reservesFunded - reservesReleased

  // Modelo simple v1:
  // - saldo real = ingresos confirmados - gastos - depósitos ahorro + retiros ahorro - fondos reserva + liberaciones reserva
  // - reservado = fondos reserva - liberaciones reserva
  // - ahorrado = depósitos - retiros
  // - libre = saldo real - reservado
  const realBalance = confirmedIncome - expensesTotal - savingsDeposits + savingsWithdrawals - reservesFunded + reservesReleased

  return {
    confirmedIncome,
    expensesTotal,
    savingsNet,
    reservesNet,
    realBalance,
    reservedMoney: reservesNet,
    savedMoney: savingsNet,
    freeMoney: realBalance - reservesNet,
  }
}
