// Dates, times and money. All times are shown in Amman time.
export const TZ = 'Asia/Amman'

const locale = (lang) => (lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB')

// "YYYY-MM-DD" for today in Amman
export function ammanToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
}

// "YYYY-MM-DD" (Amman) of a timestamp
export function ammanDateOf(ts) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(ts))
}

export function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// Start of an available time as a real moment. Jordan uses UTC+3 all year.
export function slotStart(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr.slice(0, 5)}:00+03:00`)
}

export function fmtDay(dateStr, lang) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long',
  }).format(new Date(dateStr + 'T12:00:00Z'))
}

export function fmtDate(dateStr, lang) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
  }).format(new Date(dateStr + 'T12:00:00Z'))
}

export function fmtClock(timeStr, lang) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: 'UTC', hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(`1970-01-01T${timeStr.slice(0, 5)}:00Z`))
}

export function fmtTime(ts, lang) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(ts))
}

export function fmtDateTime(ts, lang) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(ts))
}

export function jod(amount, lang) {
  return `${Number(amount).toFixed(2)} ${lang === 'ar' ? 'د.أ' : 'JOD'}`
}

export const HOURS_24 = 24 * 60 * 60 * 1000

// Short labels for the day buttons, e.g. "Sun" and "6 Dec"
export function dayButtonLabels(dateStr, lang) {
  const d = new Date(dateStr + 'T12:00:00Z')
  const loc = locale(lang)
  return {
    weekday: new Intl.DateTimeFormat(loc, { timeZone: 'UTC', weekday: 'short' }).format(d),
    // Arabic month names are long, so Arabic uses day/month numbers
    dayMonth: new Intl.DateTimeFormat(loc, { timeZone: 'UTC', day: 'numeric', month: lang === 'ar' ? 'numeric' : 'short' }).format(d),
  }
}

// An embedded one-to-one relation (for example a session's payment, since
// payments.session_id is UNIQUE) comes back as ONE object or null, not an
// array. asList() turns it into a list either way.
export function asList(x) {
  if (Array.isArray(x)) return x
  return x ? [x] : []
}
