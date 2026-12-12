import { describe, it, expect } from 'vitest'
import { bookingAvailability, formatPrice, formatEventDate, toDateTimeLocal } from './events'

const now = new Date('2027-01-15T10:00:00Z')
const event = (overrides = {}) => ({
  dateTime: '2027-02-01T13:30:00Z',
  seatsAvailable: 10,
  ...overrides,
})

describe('bookingAvailability', () => {
  it('is bookable when the event is in the future and has seats', () => {
    expect(bookingAvailability(event(), now)).toEqual({ canBook: true, reason: null })
  })

  it('is not bookable when sold out', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), now)).toEqual({
      canBook: false,
      reason: 'Sold out',
    })
  })

  it('is not bookable once the event has started', () => {
    expect(bookingAvailability(event({ dateTime: '2027-01-15T10:00:00Z' }), now)).toEqual({
      canBook: false,
      reason: 'Already started',
    })
  })

  it('reports "already started" before "sold out"', () => {
    const past = event({ dateTime: '2027-01-01T00:00:00Z', seatsAvailable: 0 })
    expect(bookingAvailability(past, now).reason).toBe('Already started')
  })
})

describe('formatPrice', () => {
  it('formats rupees without decimals for whole amounts', () => {
    expect(formatPrice(1500)).toBe('₹1,500')
  })

  it('keeps paise when present', () => {
    expect(formatPrice(99.5)).toBe('₹99.50')
  })

  it('shows free events as Free', () => {
    expect(formatPrice(0)).toBe('Free')
  })
})

describe('formatEventDate', () => {
  it('returns day, month, weekday and time parts in the given time zone', () => {
    expect(formatEventDate('2027-02-01T13:30:00Z', 'Asia/Kolkata')).toEqual({
      day: '1',
      month: 'Feb',
      weekday: 'Mon',
      time: '7:00 pm',
      full: 'Mon, 1 Feb 2027, 7:00 pm',
    })
  })
})

describe('toDateTimeLocal', () => {
  it('formats a date for a datetime-local input in local time', () => {
    const date = new Date(2027, 1, 3, 9, 5)
    expect(toDateTimeLocal(date)).toBe('2027-02-03T09:05')
  })
})
