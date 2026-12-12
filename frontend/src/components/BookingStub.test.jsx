import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookingStub from './BookingStub'

const booking = {
  id: 'b1',
  tickets: 3,
  totalPrice: 4500,
  status: 'confirmed',
  bookedAt: '2027-01-10T08:00:00Z',
  canCancel: true,
  event: { name: 'Rock Night', venue: 'Delhi Arena', category: 'concert', dateTime: '2027-02-01T13:30:00Z' },
}

describe('BookingStub', () => {
  it('shows the booking summary', () => {
    render(<BookingStub booking={booking} onCancel={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByText('3 tickets')).toBeInTheDocument()
    expect(screen.getByText('₹4,500')).toBeInTheDocument()
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
  })

  it('offers Cancel when the booking can still be cancelled', async () => {
    const onCancel = vi.fn()
    render(<BookingStub booking={booking} onCancel={onCancel} />)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }))

    expect(onCancel).toHaveBeenCalledWith(booking)
  })

  it('hides Cancel for cancelled bookings and marks them', () => {
    render(<BookingStub booking={{ ...booking, status: 'cancelled', canCancel: false }} onCancel={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(screen.getByText('Cancelled')).toBeInTheDocument()
  })

  it('hides Cancel once the event has started', () => {
    render(<BookingStub booking={{ ...booking, canCancel: false }} onCancel={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })
})
