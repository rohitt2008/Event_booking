import { describe, it, expect, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MyBookingsPage from './MyBookingsPage'
import { fakeApi, renderWithProviders, userSession } from '../test/renderWithProviders'

const event = { name: 'Rock Night', venue: 'Delhi Arena', category: 'concert', dateTime: '2030-02-01T13:30:00Z' }
const booking = { id: 'b1', tickets: 2, totalPrice: 1000, status: 'confirmed', canCancel: true, bookedAt: '2029-12-01T10:00:00Z', event }

describe('MyBookingsPage', () => {
  it("lists the user's bookings", async () => {
    const api = fakeApi({ listMyBookings: vi.fn().mockResolvedValue([booking]) })
    renderWithProviders(<MyBookingsPage />, { api, session: userSession })

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
  })

  it('invites the user to browse events when there are no bookings', async () => {
    renderWithProviders(<MyBookingsPage />, { session: userSession })

    expect(await screen.findByText("You haven't booked anything yet.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/')
  })

  it('cancels a booking after confirmation and refreshes the list', async () => {
    const api = fakeApi({
      listMyBookings: vi
        .fn()
        .mockResolvedValueOnce([booking])
        .mockResolvedValueOnce([{ ...booking, status: 'cancelled', canCancel: false }]),
      cancelBooking: vi.fn().mockResolvedValue({ ...booking, status: 'cancelled' }),
    })
    renderWithProviders(<MyBookingsPage />, { api, session: userSession })

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }))

    expect(api.cancelBooking).toHaveBeenCalledWith('b1')
    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Booking cancelled. 2 seats were released.')
  })
})
