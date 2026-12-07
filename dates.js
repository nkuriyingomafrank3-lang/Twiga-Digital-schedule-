// All schedule dates/times are shown in the studio timezone (settings.timezone, default Africa/Kigali).
let TZ = 'Africa/Kigali'
let LOCALE = 'en'
export const setTz = (tz) => { if (tz) TZ = tz }
export const setLocale = (l) => { LOCALE = l }
const fmt = (opts) => new Intl.DateTimeFormat(LOCALE === 'rw' ? 'rw' : 'en-GB', { timeZone: TZ, ...opts })
export const fmtDate = (iso) => fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))
export const fmtTime = (iso) => fmt({ hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))
export const fmtDateTime = (iso) => iso ? `${fmtDate(iso)}, ${fmtTime(iso)}` : ''
export const fmtRange = (a, b) => `${fmtTime(a)}–${fmtTime(b)}`
export const dateStr = (d = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d))
export const todayStr = () => dateStr(new Date())
export const addDays = (s, n) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
export const labelDate = (s) =>
  new Intl.DateTimeFormat(LOCALE === 'rw' ? 'rw' : 'en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(`${s}T00:00:00Z`))
export const weekdayIdx = (s) => (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7 // Monday = 0
export const startOfWeek = (s) => addDays(s, -weekdayIdx(s))
export const startOfMonth = (s) => `${s.slice(0, 8)}01`
export const endOfMonth = (s) => { const [y, m] = s.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) }
// Query window (UTC) padded by a day each side; callers then filter with dateStr() so timezone edges are exact.
export const rangeISO = (from, to) => [`${addDays(from, -1)}T00:00:00Z`, `${addDays(to, 2)}T00:00:00Z`]
export const inRange = (iso, from, to) => { const d = dateStr(iso); return d >= from && d <= to }
export const hoursUntil = (iso) => (new Date(iso).getTime() - Date.now()) / 3600000
export const hhmm = (t) => (t || '').slice(0, 5)
