export interface BudgetStatus {
  spent: number
  limit: number
  remaining: number
  percent: number
  level: 'ok' | 'warning' | 'danger'
}

export function computeBudgetStatus(spent: number, limit: number): BudgetStatus {
  const safeLimit = Math.max(0, Math.trunc(limit))
  const safeSpent = Math.max(0, Math.trunc(spent))
  const remaining = safeLimit - safeSpent
  const percent = safeLimit > 0 ? Math.round((safeSpent / safeLimit) * 100) : (safeSpent > 0 ? 100 : 0)
  const level: BudgetStatus['level'] = percent >= 100 ? 'danger' : percent >= 80 ? 'warning' : 'ok'
  return { spent: safeSpent, limit: safeLimit, remaining, percent, level }
}
