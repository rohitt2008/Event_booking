export const EMPTY_FILTERS = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' }

/** Turns local calendar dates from the inputs into an ISO range covering whole days. */
export function toSearchParams(filters) {
  const params = { ...filters }
  if (filters.from) params.from = new Date(`${filters.from}T00:00:00`).toISOString()
  if (filters.to) params.to = new Date(`${filters.to}T23:59:59.999`).toISOString()
  return params
}
