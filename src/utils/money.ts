import type { CLP } from '@/types/domain'

export function toCLP(value: number): CLP {
  if (!Number.isFinite(value)) throw new Error('Monto inválido')
  return Math.trunc(value)
}

export function formatCLP(amount: CLP): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function parseCLPInput(raw: string): CLP {
  const cleaned = raw.replace(/[^0-9-]/g, '')
  const n = Number(cleaned)
  if (!Number.isFinite(n)) return 0
  return Math.trunc(n)
}
