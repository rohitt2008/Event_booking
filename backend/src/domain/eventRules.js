const { ValidationError } = require('../errors');

const CATEGORIES = Object.freeze(['concert', 'conference', 'sports', 'theatre', 'comedy', 'workshop']);

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A whole number >= min. Strings are rejected on purpose: clients must send numbers. */
function isWholeNumber(value, min) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min;
}

function requireText(value, label) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new ValidationError(`${label} is required`);
  return text;
}

function normaliseCode(code) {
  return requireText(code, 'Event code').toUpperCase();
}

function requireCategory(category) {
  const value = typeof category === 'string' ? category.trim().toLowerCase() : '';
  if (!CATEGORIES.includes(value)) {
    throw new ValidationError(`Category must be one of: ${CATEGORIES.join(', ')}`);
  }
  return value;
}

function parseDate(value, label = 'Date') {
  const date = value instanceof Date ? new Date(value) : new Date(value ?? NaN);
  if (value === null || value === undefined || value === '' || Number.isNaN(date.getTime())) {
    throw new ValidationError(`${label} must be a valid date`);
  }
  return date;
}

/** Parses the end of a date range; a bare YYYY-MM-DD covers that whole day (UTC). */
function parseRangeEnd(value) {
  const date = parseDate(value, 'End date');
  if (typeof value === 'string' && DATE_ONLY.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
}

function requireFutureDate(value, now) {
  const date = parseDate(value, 'Event date');
  if (date <= now) throw new ValidationError('Event date must be in the future');
  return date;
}

function requirePrice(price) {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new ValidationError('Price must be a number of 0 or more');
  }
  return Math.round(price * 100) / 100;
}

function requireSeats(seats) {
  if (!isWholeNumber(seats, 0)) {
    throw new ValidationError('Seats available must be a whole number of 0 or more');
  }
  return seats;
}

/** Parses an optional numeric query-string value (query params arrive as strings). */
function parseOptionalNumber(value, label) {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw new ValidationError(`${label} must be a number of 0 or more`);
  }
  return number;
}

module.exports = {
  CATEGORIES,
  isWholeNumber,
  requireText,
  normaliseCode,
  requireCategory,
  parseDate,
  parseRangeEnd,
  requireFutureDate,
  requirePrice,
  requireSeats,
  parseOptionalNumber,
};
