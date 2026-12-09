import { describe, expect, it } from 'vitest'
import { hasVersionConflict, nextVersion } from '@/services/sync/conflict'

describe('conflict/version helpers', () => {
  it('detecta conflicto cuando versión remota difiere de base', () => {
    expect(hasVersionConflict(1, 2)).toBe(true)
    expect(hasVersionConflict(2, 1)).toBe(true)
  })

  it('no hay conflicto si remoto no existe o coincide', () => {
    expect(hasVersionConflict(1, null)).toBe(false)
    expect(hasVersionConflict(3, 3)).toBe(false)
  })

  it('incrementa versión de forma segura', () => {
    expect(nextVersion(0)).toBe(1)
    expect(nextVersion(2)).toBe(3)
  })
})
