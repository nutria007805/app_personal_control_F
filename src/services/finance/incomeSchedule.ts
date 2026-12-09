import type { Income } from '@/types/domain'

export const INCOME_2027 = {
  saturday: 30000,
  sunday: 25000,
} as const

export function generateWeekendIncomes2027(userId: string): Omit<Income, 'id' | 'created_at' | 'updated_at' | 'version' | 'deleted_at'>[] {
  const items: Omit<Income, 'id' | 'created_at' | 'updated_at' | 'version' | 'deleted_at'>[] = []
  const start = new Date(2027, 0, 1) // local
  const end = new Date(2027, 11, 31)

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const day = d.getDay() // 0 domingo, 6 sábado
    if (day !== 0 && day !== 6) continue
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const date = `${yyyy}-${mm}-${dd}`
    const expected = day === 6 ? INCOME_2027.saturday : INCOME_2027.sunday
    items.push({
      user_id: userId,
      account_id: null,
      category_id: null,
      expected_amount: expected,
      actual_amount: null,
      date,
      status: 'expected',
      source: 'salary',
      note: day === 6 ? 'Ingreso sábado' : 'Ingreso domingo',
    })
  }
  return items
}
