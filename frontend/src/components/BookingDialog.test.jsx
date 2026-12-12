import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookingDialog from './BookingDialog'

const event = {
  id: 'e1',
  name: 'Rock Night',
  venue: 'Delhi Arena',
  dateTime: '2027-02-01T13:30:00Z',
  price: 500,
  seatsAvailable: 4,
}

const renderDialog = (props = {}) =>
  render(<BookingDialog event={event} onConfirm={vi.fn()} onClose={vi.fn()} {...props} />)

describe('BookingDialog', () => {
  it('starts at one ticket and shows the total', () => {
    renderDialog()

    expect(screen.getByLabelText('Tickets')).toHaveValue(1)
    expect(screen.getByText('₹500')).toBeInTheDocument()
  })

  it('updates the total as the quantity changes', async () => {
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }))

    expect(screen.getByLabelText('Tickets')).toHaveValue(3)
    expect(screen.getByText('₹1,500')).toBeInTheDocument()
  })

  it('does not go above the seats available or below one', async () => {
    renderDialog()
    const add = screen.getByRole('button', { name: 'Add a ticket' })
    const remove = screen.getByRole('button', { name: 'Remove a ticket' })

    expect(remove).toBeDisabled()
    for (let i = 0; i < 5; i += 1) await userEvent.click(add)

    expect(screen.getByLabelText('Tickets')).toHaveValue(4)
    expect(add).toBeDisabled()
  })

  it('explains and blocks an out-of-range typed quantity', async () => {
    renderDialog()
    const input = screen.getByLabelText('Tickets')

    await userEvent.clear(input)
    await userEvent.type(input, '9')

    expect(screen.getByText('Only 4 seats are available.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled()
  })

  it('confirms with the chosen number of tickets', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    renderDialog({ onConfirm })

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking for ₹1,000' }))

    expect(onConfirm).toHaveBeenCalledWith(2)
  })

  it('shows the server error when booking fails', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('This event is sold out'))
    renderDialog({ onConfirm })

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This event is sold out')
  })

  it('closes when Cancel is clicked', async () => {
    const onClose = vi.fn()
    renderDialog({ onClose })

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalled()
  })
})
