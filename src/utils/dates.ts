export function nowIso(): string {
  return new Date().toISOString()
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function monthKey(dateIso: string): string {
  return dateIso.slice(0, 7) // YYYY-MM
}
