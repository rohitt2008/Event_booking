import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventTicket from './EventTicket'

const now = new Date('2027-01-15T10:00:00Z')
const baseEvent = {
  id: 'e1',
  code: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'Delhi Arena',
  category: 'concert',
  dateTime: '2027-02-01T13:30:00Z',
  price: 1500,
  seatsAvailable: 12,
}

const renderTicket = (props = {}) =>
  render(<EventTicket event={baseEvent} now={now} onBook={vi.fn()} {...props} />)

describe('EventTicket', () => {
  it('shows the event details', () => {
    renderTicket()

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByText('Delhi Arena')).toBeInTheDocument()
    expect(screen.getByText('₹1,500')).toBeInTheDocument()
    expect(screen.getByText('12 seats left')).toBeInTheDocument()
  })

  it('calls onBook with the event when Book is clicked', async () => {
    const onBook = vi.fn()
    renderTicket({ onBook })

    await userEvent.click(screen.getByRole('button', { name: 'Book' }))

    expect(onBook).toHaveBeenCalledWith(baseEvent)
  })

  it('disables booking and says so when sold out', () => {
    renderTicket({ event: { ...baseEvent, seatsAvailable: 0 } })

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()
  })

  it('disables booking once the event has started', () => {
    renderTicket({ event: { ...baseEvent, dateTime: '2027-01-15T09:00:00Z' } })

    expect(screen.getByRole('button', { name: 'Already started' })).toBeDisabled()
  })

  it('uses singular wording for the last seat', () => {
    renderTicket({ event: { ...baseEvent, seatsAvailable: 1 } })

    expect(screen.getByText('1 seat left')).toBeInTheDocument()
  })

  it('hides admin actions from regular users', () => {
    renderTicket()

    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
  })

  it('shows admin actions to admins', async () => {
    const onEdit = vi.fn()
    const onAddSeats = vi.fn()
    const onDelete = vi.fn()
    renderTicket({ isAdmin: true, onEdit, onAddSeats, onDelete })

    await userEvent.click(screen.getByRole('button', { name: 'Edit Rock Night' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add seats to Rock Night' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete Rock Night' }))

    expect(onEdit).toHaveBeenCalledWith(baseEvent)
    expect(onAddSeats).toHaveBeenCalledWith(baseEvent)
    expect(onDelete).toHaveBeenCalledWith(baseEvent)
  })
})
