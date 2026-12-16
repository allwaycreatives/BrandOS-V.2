// Dates for tasks and projects are saved as a plain day (no time of day), so we always show them as that same day.
export type DateLike = string | Date | null | undefined

export function asDate(d: DateLike): Date | null {
  if (!d) return null
  const x = d instanceof Date ? d : new Date(d)
  return Number.isNaN(x.getTime()) ? null : x
}

// "12 Dec"
export function formatDue(d: DateLike): string {
  const x = asDate(d)
  return x ? x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : ''
}

// "2026-12-12", for date inputs
export function dayValue(d: DateLike): string {
  const x = asDate(d)
  return x ? x.toISOString().slice(0, 10) : ''
}

// Today as "2026-12-12" on this device
export function todayDay(): string {
  const n = new Date()
  const p = (v: number) => String(v).padStart(2, '0')
  return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`
}

export function isOverdue(d: DateLike, status?: string): boolean {
  if (status === 'done') return false
  const v = dayValue(d)
  return !!v && v < todayDay()
}
