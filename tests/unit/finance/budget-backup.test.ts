import { describe, expect, it } from 'vitest'
import { computeBudgetStatus } from '@/services/finance/budgets'
import { validateBackupPayload } from '@/utils/backup'

describe('computeBudgetStatus', () => {
  it('marca alerta al 80% y peligro al 100%', () => {
    expect(computeBudgetStatus(40000, 50000).level).toBe('warning')
    expect(computeBudgetStatus(50000, 50000).level).toBe('danger')
    expect(computeBudgetStatus(10000, 50000).level).toBe('ok')
  })

  it('calcula restante y porcentaje', () => {
    const r = computeBudgetStatus(30000, 60000)
    expect(r.percent).toBe(50)
    expect(r.remaining).toBe(30000)
  })
})

describe('validateBackupPayload', () => {
  it('acepta respaldo válido', () => {
    const r = validateBackupPayload({
      app: 'mi-finanzas',
      version: 1,
      exported_at: '2026-01-01T00:00:00Z',
      user_id: null,
      tables: { expenses: [], incomes: [] },
    })
    expect(r.ok).toBe(true)
  })

  it('rechaza formato inválido', () => {
    expect(validateBackupPayload(null).ok).toBe(false)
    expect(validateBackupPayload({ app: 'otra-app', version: 1, tables: {} }).ok).toBe(false)
    expect(validateBackupPayload({ app: 'mi-finanzas', version: 2, tables: {} }).ok).toBe(false)
    expect(validateBackupPayload({ app: 'mi-finanzas', version: 1, tables: { nope: [] } }).ok).toBe(false)
  })
})
