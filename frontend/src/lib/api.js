/** Error thrown for any failed API call; `message` is safe to show to users. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function toQueryString(params) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.append(key, value)
  })
  const text = query.toString()
  return text ? `?${text}` : ''
}

/**
 * Creates the API client. Dependencies are injected so tests can pass a fake
 * fetch and the app can plug in its auth state.
 */
export function createApi({ baseUrl = '', fetch = globalThis.fetch.bind(globalThis), getToken = () => null, onUnauthorized = () => {} }) {
  const rootUrl = baseUrl.replace(/\/+$/, '')

  async function request(path, { method = 'GET', body } = {}) {
    const token = getToken()
    const headers = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`

    let response
    try {
      response = await fetch(`${rootUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError("Can't reach the server. Check your connection and try again.", 0)
    }

    const text = await response.text()
    const data = text ? JSON.parse(text) : null

    if (!response.ok) {
      if (response.status === 401 && token) onUnauthorized()
      throw new ApiError(data?.error || `Request failed (${response.status})`, response.status)
    }
    return data
  }

  return {
    register: (details) => request('/api/auth/register', { method: 'POST', body: details }),
    login: (credentials) => request('/api/auth/login', { method: 'POST', body: credentials }),

    listEvents: () => request('/api/events'),
    searchEvents: (filters) => request(`/api/events/search${toQueryString(filters)}`),
    createEvent: (event) => request('/api/events', { method: 'POST', body: event }),
    updateEvent: (id, changes) => request(`/api/events/${id}`, { method: 'PUT', body: changes }),
    deleteEvent: (id) => request(`/api/events/${id}`, { method: 'DELETE' }),
    addSeats: (id, seats) => request(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

    bookEvent: (id, tickets) => request(`/api/events/${id}/book`, { method: 'POST', body: { tickets } }),
    listMyBookings: () => request('/api/bookings/me'),
    cancelBooking: (id) => request(`/api/bookings/${id}/cancel`, { method: 'POST' }),
  }
}
