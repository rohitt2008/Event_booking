import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { createApi } from '../lib/api'

const STORAGE_KEY = 'stubs.session'
const AuthContext = createContext(null)

function readSession(storage) {
  try {
    return JSON.parse(storage.getItem(STORAGE_KEY)) || null
  } catch {
    return null
  }
}

const defaultClient = (options) => createApi({ baseUrl: import.meta.env.VITE_API_URL || '', ...options })

/**
 * Holds the signed-in session (JWT + profile), persists it, and provides an
 * API client that always sends the current token. Storage and the client
 * factory are injectable for tests.
 */
export function AuthProvider({ children, storage = window.localStorage, createClient = defaultClient }) {
  const [session, setSession] = useState(() => readSession(storage))
  const tokenRef = useRef(session?.token)

  const saveSession = useCallback(
    (next) => {
      tokenRef.current = next?.token
      if (next) storage.setItem(STORAGE_KEY, JSON.stringify(next))
      else storage.removeItem(STORAGE_KEY)
      setSession(next)
    },
    [storage],
  )

  const logout = useCallback(() => saveSession(null), [saveSession])

  const api = useMemo(
    () => createClient({ getToken: () => tokenRef.current, onUnauthorized: logout }),
    [createClient, logout],
  )

  const value = useMemo(
    () => ({
      api,
      session,
      user: session?.user ?? null,
      isAdmin: session?.user?.role === 'admin',
      login: async (credentials) => saveSession(await api.login(credentials)),
      register: async (details) => saveSession(await api.register(details)),
      logout,
    }),
    [api, session, saveSession, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
