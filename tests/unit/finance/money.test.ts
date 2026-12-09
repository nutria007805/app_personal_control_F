import { describe, expect, it } from 'vitest'
import { formatCLP, parseCLPInput, toCLP } from '@/utils/money'

describe('money utils (CLP enteros)', () => {
  it('toCLP trunca decimales y mantiene enteros', () => {
    expect(toCLP(1000)).toBe(1000)
    expect(toCLP(1000.9)).toBe(1000)
    expect(toCLP(-500.7)).toBe(-500)
  })

  it('parseCLPInput extrae solo dígitos/signo', () => {
    expect(parseCLPInput('$ 12.345')).toBe(12345)
    expect(parseCLPInput('60000')).toBe(60000)
    expect(parseCLPInput('')).toBe(0)
  })

  it('formatCLP formatea en pesos chilenos', () => {
    const formatted = formatCLP(12345)
    expect(formatted).toContain('12')
    expect(formatted).toContain('345')
  })
})
