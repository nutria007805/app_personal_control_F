import { describe, expect, it } from 'vitest'
import { countWorkdaysInMonth, isWorkday, transportCostForMonth } from '@/services/finance/workdays'

describe('workdays / transporte', () => {
  it('detecta lunes-viernes como laboral y fin de semana no', () => {
    expect(isWorkday('2027-01-04')).toBe(true) // lunes
    expect(isWorkday('2027-01-08')).toBe(true) // viernes
    expect(isWorkday('2027-01-02')).toBe(false) // sábado
    expect(isWorkday('2027-01-03')).toBe(false) // domingo
  })

  it('calcula costo de transporte mensual (solo días laborales * 600)', () => {
    // Enero 2027: 21 días laborales aprox (según calendario real)
    const days = countWorkdaysInMonth('2027-01')
    expect(days).toBeGreaterThan(0)
    expect(transportCostForMonth('2027-01')).toBe(days * 600)
  })
})
