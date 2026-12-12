/** Display helpers and client-side rules for events. */

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'workshop']

/**
 * Whether the "Book" button should be enabled. Mirrors the server rules so the
 * UI can explain why booking is unavailable; the server still enforces them.
 */
export function bookingAvailability(event, now = new Date()) {
  if (new Date(event.dateTime).getTime() <= now.getTime()) {
    return { canBook: false, reason: 'Already started' }
  }
  if (event.seatsAvailable <= 0) {
    return { canBook: false, reason: 'Sold out' }
  }
  return { canBook: true, reason: null }
}

export function formatPrice(amount) {
  if (amount === 0) return 'Free'
  const hasPaise = !Number.isInteger(amount)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

/** Splits a date into the parts the ticket stub shows. */
export function formatEventDate(value, timeZone) {
  const date = new Date(value)
  const part = (options) => new Intl.DateTimeFormat('en-IN', { timeZone, ...options }).format(date)
  const time = part({ hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()
  const weekday = part({ weekday: 'short' })
  const day = part({ day: 'numeric' })
  const month = part({ month: 'short' })
  const year = part({ year: 'numeric' })
  return { day, month, weekday, time, full: `${weekday}, ${day} ${month} ${year}, ${time}` }
}

/** "YYYY-MM-DDTHH:mm" in local time, the format a datetime-local input expects. */
export function toDateTimeLocal(value) {
  const date = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
