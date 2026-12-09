/**
 * Regla de transporte: $600 por día, solo lunes a viernes.
 * Sábados y domingos: sin transporte laboral.
 */
export const TRANSPORT_DAILY_CLP = 600

export function isWorkday(dateIso: string): boolean {
  const d = new Date(dateIso + 'T00:00:00')
  const day = d.getDay() // 0=dom, 6=sab
  return day >= 1 && day <= 5
}

export function countWorkdaysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  let count = 0
  for (let day = 1; day <= last; day++) {
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    if (isWorkday(iso)) count++
  }
  return count
}

export function transportCostForMonth(month: string): number {
  return countWorkdaysInMonth(month) * TRANSPORT_DAILY_CLP
}
