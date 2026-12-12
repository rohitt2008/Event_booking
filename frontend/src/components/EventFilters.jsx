import { useState } from 'react'
import { CATEGORIES } from '../lib/events'
import { categoryStyle } from '../lib/categories'

export const EMPTY_FILTERS = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' }

/** Turns local calendar dates from the inputs into an ISO range covering whole days. */
export function toSearchParams(filters) {
  const params = { ...filters }
  if (filters.from) params.from = new Date(`${filters.from}T00:00:00`).toISOString()
  if (filters.to) params.to = new Date(`${filters.to}T23:59:59.999`).toISOString()
  return params
}

/** Search box plus filters for venue, category, date range and price range. */
export default function EventFilters({ onSearch, onClear, searching }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const update = (field) => (e) => setFilters({ ...filters, [field]: e.target.value })

  function submit(e) {
    e.preventDefault()
    onSearch(filters)
  }

  function clear() {
    setFilters(EMPTY_FILTERS)
    onClear()
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-4 ring-1 ring-line sm:p-5" role="search">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="filter-name" className="sr-only">Search events</label>
        <input
          id="filter-name"
          type="search"
          placeholder="Search by event name"
          className="field flex-1 text-base"
          value={filters.name}
          onChange={update('name')}
        />
        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary flex-1 sm:flex-none" disabled={searching}>
            Search
          </button>
          <button type="button" className="btn btn-quiet ring-1 ring-line" onClick={clear}>
            Clear
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="filter-venue" className="label">Venue or city</label>
          <input id="filter-venue" className="field" value={filters.venue} onChange={update('venue')} />
        </div>
        <div>
          <label htmlFor="filter-category" className="label">Category</label>
          <select id="filter-category" className="field" value={filters.category} onChange={update('category')}>
            <option value="">Any category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{categoryStyle(c).label}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min" className="label">Min price</label>
            <input id="filter-min" type="number" min="0" inputMode="numeric" className="field" value={filters.minPrice} onChange={update('minPrice')} />
          </div>
          <div>
            <label htmlFor="filter-max" className="label">Max price</label>
            <input id="filter-max" type="number" min="0" inputMode="numeric" className="field" value={filters.maxPrice} onChange={update('maxPrice')} />
          </div>
        </div>
        <div>
          <label htmlFor="filter-from" className="label">From date</label>
          <input id="filter-from" type="date" className="field" value={filters.from} onChange={update('from')} />
        </div>
        <div>
          <label htmlFor="filter-to" className="label">To date</label>
          <input id="filter-to" type="date" className="field" value={filters.to} onChange={update('to')} />
        </div>
      </div>
    </form>
  )
}
