import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createApi, ApiError } from './api'

function jsonResponse(status, body) {
  return Promise.resolve(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('api client', () => {
  let fetchMock
  let token
  let onUnauthorized
  let api

  beforeEach(() => {
    fetchMock = vi.fn()
    token = 'abc.def.ghi'
    onUnauthorized = vi.fn()
    api = createApi({ baseUrl: 'http://api.test', fetch: fetchMock, getToken: () => token, onUnauthorized })
  })

  it('sends the bearer token and JSON body', async () => {
    fetchMock.mockReturnValue(jsonResponse(201, { id: 'b1' }))

    const result = await api.bookEvent('e1', 2)

    expect(result).toEqual({ id: 'b1' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/events/e1/book')
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe('Bearer abc.def.ghi')
    expect(JSON.parse(init.body)).toEqual({ tickets: 2 })
  })

  it('omits the Authorization header when signed out', async () => {
    token = null
    fetchMock.mockReturnValue(jsonResponse(200, { token: 't', user: {} }))

    await api.login({ email: 'a@b.c', password: 'secret1' })

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('builds the search query string from non-empty filters only', async () => {
    fetchMock.mockReturnValue(jsonResponse(200, []))

    await api.searchEvents({ name: 'rock', category: '', minPrice: 100, venue: undefined })

    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/events/search?name=rock&minPrice=100')
  })

  it('throws an ApiError carrying the server message and status', async () => {
    fetchMock.mockReturnValue(jsonResponse(400, { error: 'Only 3 seats are available for this event' }))

    const error = await api.bookEvent('e1', 5).catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Only 3 seats are available for this event')
  })

  it('reports a network failure in plain words', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(api.listEvents()).rejects.toThrow("Can't reach the server. Check your connection and try again.")
  })

  it('handles empty 204 responses', async () => {
    fetchMock.mockReturnValue(jsonResponse(204))

    await expect(api.deleteEvent('e1')).resolves.toBeNull()
  })

  it('signals an expired session on 401 for authenticated requests', async () => {
    fetchMock.mockReturnValue(jsonResponse(401, { error: 'Invalid or expired token' }))

    await expect(api.listMyBookings()).rejects.toThrow(ApiError)
    expect(onUnauthorized).toHaveBeenCalled()
  })

  it('strips trailing slashes from baseUrl', async () => {
    fetchMock.mockReturnValue(jsonResponse(200, []))
    const trailingApi = createApi({ baseUrl: 'http://api.test///', fetch: fetchMock })

    await trailingApi.listEvents()

    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/events')
  })
})
