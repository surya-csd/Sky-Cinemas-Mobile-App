// Vista times are cinema-local with no offset: they are read from the text and never converted through the phone's time zone.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const parts = (iso: string) => {
  const [y = 0, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }
}

/** "2026-12-28T21:30:00" → "9:30 PM" */
export function formatTime(startsAt: string): string {
  const match = /T(\d{2}):(\d{2})/.exec(startsAt)
  if (!match) return ''
  const hour = Number(match[1])
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`
}

/** "2026-12-28" → "Mon 28 Dec" */
export function formatDay(iso: string): string {
  const { m, d, dow } = parts(iso)
  return `${DAYS[dow]} ${d} ${MONTHS[m - 1]}`
}

export function formatDayParts(iso: string): { weekday: string; day: string; month: string } {
  const { m, d, dow } = parts(iso)
  return { weekday: DAYS[dow] ?? '', day: String(d), month: MONTHS[m - 1] ?? '' }
}

export function formatDate(iso: string): string {
  const { y, m, d } = parts(iso)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

export function formatRunTime(minutes: number | null): string {
  if (!minutes) return ''
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

/** Ticket prices are shown with exactly 2 decimals, as on the website. */
export function formatKWD(amount: number | null | undefined): string {
  return typeof amount === 'number' && Number.isFinite(amount) ? `${amount.toFixed(2)} KWD` : '—'
}
