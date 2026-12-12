import { describe, it, expect, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventsPage from './EventsPage'
import { adminSession, fakeApi, renderWithProviders, userSession } from '../test/renderWithProviders'

const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString()
const events = [
  { id: 'e1', code: 'ROCK', name: 'Rock Night', venue: 'Delhi Arena', category: 'concert', dateTime: future, price: 500, seatsAvailable: 5 },
  { id: 'e2', code: 'TECH', name: 'Tech Summit', venue: 'Pune Expo', category: 'conference', dateTime: future, price: 3000, seatsAvailable: 0 },
]

describe('EventsPage', () => {
  it('lists upcoming events', async () => {
    const api = fakeApi({ listEvents: vi.fn().mockResolvedValue(events) })
    renderWithProviders(<EventsPage />, { api, session: userSession })

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tech Summit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()
  })

  it('searches with the chosen filters', async () => {
    const api = fakeApi({
      listEvents: vi.fn().mockResolvedValue(events),
      searchEvents: vi.fn().mockResolvedValue([events[1]]),
    })
    renderWithProviders(<EventsPage />, { api, session: userSession })
    await screen.findByRole('heading', { name: 'Rock Night' })

    await userEvent.type(screen.getByLabelText('Search events'), 'tech')
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'conference')
    await userEvent.type(screen.getByLabelText('Max price'), '5000')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(api.searchEvents).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'tech', category: 'conference', maxPrice: '5000' }),
    )
    expect(await screen.findByText('1 event found')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Rock Night' })).not.toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    const api = fakeApi({ listEvents: vi.fn().mockResolvedValue(events), searchEvents: vi.fn().mockResolvedValue([]) })
    renderWithProviders(<EventsPage />, { api, session: userSession })
    await screen.findByRole('heading', { name: 'Rock Night' })

    await userEvent.type(screen.getByLabelText('Search events'), 'opera')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('No events match these filters.')).toBeInTheDocument()
  })

  it('books tickets and updates the seats shown', async () => {
    const api = fakeApi({
      listEvents: vi.fn().mockResolvedValueOnce(events).mockResolvedValueOnce([{ ...events[0], seatsAvailable: 3 }, events[1]]),
      bookEvent: vi.fn().mockResolvedValue({ id: 'b1', tickets: 2 }),
    })
    renderWithProviders(<EventsPage />, { api, session: userSession })

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }))
    const dialog = screen.getByRole('dialog', { name: 'Book Rock Night' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add a ticket' }))
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }))

    expect(api.bookEvent).toHaveBeenCalledWith('e1', 2)
    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for Rock Night')
    expect(await screen.findByText('3 seats left')).toBeInTheDocument()
  })

  it('shows the admin tools only to admins', async () => {
    const api = fakeApi({ listEvents: vi.fn().mockResolvedValue(events) })
    renderWithProviders(<EventsPage />, { api, session: adminSession })

    expect(await screen.findByRole('button', { name: 'Add event' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Rock Night' })).toBeInTheDocument()
  })

  it('lets an admin create an event', async () => {
    const api = fakeApi({
      listEvents: vi.fn().mockResolvedValue([]),
      createEvent: vi.fn().mockResolvedValue({ id: 'e9' }),
    })
    renderWithProviders(<EventsPage />, { api, session: adminSession })

    await userEvent.click(await screen.findByRole('button', { name: 'Add event' }))
    const dialog = screen.getByRole('dialog', { name: 'Add event' })
    await userEvent.type(within(dialog).getByLabelText('Event code'), 'JAZZ-1')
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Jazz Evening')
    await userEvent.type(within(dialog).getByLabelText('Venue'), 'Blue Frog, Mumbai')
    await userEvent.selectOptions(within(dialog).getByLabelText('Category'), 'concert')
    await userEvent.type(within(dialog).getByLabelText('Date and time'), '2030-05-01T19:30')
    await userEvent.type(within(dialog).getByLabelText('Ticket price (₹)'), '799')
    await userEvent.type(within(dialog).getByLabelText('Seats available'), '150')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add event' }))

    expect(api.createEvent).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'JAZZ-1', name: 'Jazz Evening', category: 'concert', price: 799, seatsAvailable: 150 }),
    )
    expect(api.createEvent.mock.calls[0][0].dateTime).toBe(new Date('2030-05-01T19:30').toISOString())
    expect(await screen.findByRole('status')).toHaveTextContent('Added Jazz Evening')
  })

  it('lets an admin add seats', async () => {
    const api = fakeApi({ listEvents: vi.fn().mockResolvedValue(events), addSeats: vi.fn().mockResolvedValue({}) })
    renderWithProviders(<EventsPage />, { api, session: adminSession })

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Tech Summit' }))
    const dialog = screen.getByRole('dialog', { name: 'Add seats to Tech Summit' })
    await userEvent.type(within(dialog).getByLabelText('Seats to add'), '50')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }))

    expect(api.addSeats).toHaveBeenCalledWith('e2', 50)
  })

  it('asks before deleting an event', async () => {
    const api = fakeApi({ listEvents: vi.fn().mockResolvedValue(events), deleteEvent: vi.fn().mockResolvedValue(null) })
    renderWithProviders(<EventsPage />, { api, session: adminSession })

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete Rock Night?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete event' }))

    expect(api.deleteEvent).toHaveBeenCalledWith('e1')
  })
})
