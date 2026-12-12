import { render } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'

/** A fake API where every method is a mock; override the ones a test needs. */
export function fakeApi(overrides = {}) {
  const names = [
    'register', 'login', 'listEvents', 'searchEvents', 'createEvent', 'updateEvent',
    'deleteEvent', 'addSeats', 'bookEvent', 'listMyBookings', 'cancelBooking',
  ]
  const api = Object.fromEntries(names.map((name) => [name, vi.fn().mockResolvedValue([])]))
  return { ...api, ...overrides }
}

export const userSession = { token: 'user-token', user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role: 'user' } }
export const adminSession = { token: 'admin-token', user: { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'admin' } }

/**
 * Renders a page inside the app's providers and a router. Extra routes let a
 * test assert where a page navigated to.
 */
export function renderWithProviders(ui, { api = fakeApi(), session = null, path = '/', routes = {} } = {}) {
  const storage = new Map()
  if (session) storage.set('stubs.session', JSON.stringify(session))
  const fakeStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  }

  const result = render(
    <AuthProvider storage={fakeStorage} createClient={() => api}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={path} element={ui} />
          {Object.entries(routes).map(([routePath, element]) => (
            <Route key={routePath} path={routePath} element={element} />
          ))}
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
  return { ...result, api, storage }
}
