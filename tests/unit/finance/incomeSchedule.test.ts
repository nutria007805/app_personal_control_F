import { describe, expect, it } from 'vitest'
import { generateWeekendIncomes2027 } from '@/services/finance/incomeSchedule'

describe('generateWeekendIncomes2027', () => {
  it('genera solo sábados y domingos de 2027 con montos correctos', () => {
    const rows = generateWeekendIncomes2027('user-1')
    expect(rows.length).toBeGreaterThan(100)

    // Todos son 2027 y solo sáb/dom
    for (const r of rows) {
      expect(r.date.startsWith('2027-')).toBe(true)
      const day = new Date(r.date + 'T00:00:00').getDay()
      expect([0, 6]).toContain(day)
      if (day === 6) expect(r.expected_amount).toBe(30000)
      if (day === 0) expect(r.expected_amount).toBe(25000)
      expect(r.status).toBe('expected')
      expect(r.user_id).toBe('user-1')
    }

    // Conocidos: 2027-01-02 es sábado, 2027-01-03 domingo
    const sat = rows.find((r) => r.date === '2027-01-02')
    const sun = rows.find((r) => r.date === '2027-01-03')
    expect(sat?.expected_amount).toBe(30000)
    expect(sun?.expected_amount).toBe(25000)

    // No debe incluir un lunes
    expect(rows.find((r) => r.date === '2027-01-04')).toBeUndefined()
  })
})
