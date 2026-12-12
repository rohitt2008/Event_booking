import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'
import { ApiError } from '../lib/api'
import { fakeApi, renderWithProviders, userSession } from '../test/renderWithProviders'

describe('LoginPage', () => {
  it('signs in, remembers the session and goes to the events page', async () => {
    const api = fakeApi({ login: vi.fn().mockResolvedValue(userSession) })
    const { storage } = renderWithProviders(<LoginPage />, { api, path: '/login', routes: { '/': <p>Events home</p> } })

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(api.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' })
    expect(await screen.findByText('Events home')).toBeInTheDocument()
    expect(JSON.parse(storage.get('stubs.session')).user.name).toBe('Asha Rao')
  })

  it('shows the error from the server', async () => {
    const api = fakeApi({ login: vi.fn().mockRejectedValue(new ApiError('Invalid email or password', 401)) })
    renderWithProviders(<LoginPage />, { api, path: '/login' })

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })
})

describe('RegisterPage', () => {
  it('creates an account and signs the user in', async () => {
    const api = fakeApi({ register: vi.fn().mockResolvedValue(userSession) })
    renderWithProviders(<RegisterPage />, { api, path: '/register', routes: { '/': <p>Events home</p> } })

    await userEvent.type(screen.getByLabelText('Name'), 'Asha Rao')
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(api.register).toHaveBeenCalledWith({ name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' })
    expect(await screen.findByText('Events home')).toBeInTheDocument()
  })

  it('checks the password length before calling the server', async () => {
    const api = fakeApi()
    renderWithProviders(<RegisterPage />, { api, path: '/register' })

    await userEvent.type(screen.getByLabelText('Name'), 'Asha')
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
    await userEvent.type(screen.getByLabelText('Password'), '123')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Password must be at least 6 characters')
    expect(api.register).not.toHaveBeenCalled()
  })
})
