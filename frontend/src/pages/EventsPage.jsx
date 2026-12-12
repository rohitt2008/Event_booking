import { useCallback, useEffect, useState } from 'react'
import EventTicket from '../components/EventTicket'
import EventFilters from '../components/EventFilters'
import { toSearchParams } from '../lib/filters'
import BookingDialog from '../components/BookingDialog'
import EventFormDialog from '../components/EventFormDialog'
import AddSeatsDialog from '../components/AddSeatsDialog'
import ConfirmDialog from '../components/ConfirmDialog'
import Notice from '../components/Notice'
import { useAuth } from '../context/AuthContext'

const pluralise = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** Dashboard of upcoming events: search, book, and (for admins) manage the catalogue. */
export default function EventsPage() {
  const { api, isAdmin } = useAuth()
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [activeFilters, setActiveFilters] = useState(null)
  const [dialog, setDialog] = useState(null) // { type, event }
  const [notice, setNotice] = useState(null)

  const load = useCallback(
    async (filters = activeFilters) => {
      setStatus('loading')
      try {
        const result = filters ? await api.searchEvents(toSearchParams(filters)) : await api.listEvents()
        setEvents(result)
        setLoadError(null)
      } catch (err) {
        setLoadError(err.message)
      } finally {
        setStatus('idle')
      }
    },
    [api, activeFilters],
  )

  useEffect(() => {
    load(null)
    // Load once on mount; later loads are triggered by search and actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const search = (filters) => {
    setActiveFilters(filters)
    load(filters)
  }

  const clearSearch = () => {
    setActiveFilters(null)
    load(null)
  }

  const closeDialog = () => setDialog(null)
  const dismissNotice = useCallback(() => setNotice(null), [])

  /** Runs an action from a dialog, then closes it, refreshes the list and confirms. */
  const finish = async (action, message) => {
    await action()
    setDialog(null)
    setNotice(message)
    await load()
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-10 pb-6">
        <div>
          <h1 className="text-5xl font-extrabold leading-none [font-stretch:80%] sm:text-6xl">What&rsquo;s on</h1>
          <p className="mt-2 text-ink-soft">Pick an event, choose your seats, and you&rsquo;re in.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={() => setDialog({ type: 'create' })}>
            Add event
          </button>
        )}
      </header>

      <EventFilters onSearch={search} onClear={clearSearch} searching={status === 'loading'} />

      <section aria-labelledby="results-heading" className="mt-8">
        <h2 id="results-heading" className="sr-only">Events</h2>
        {activeFilters && status === 'idle' && !loadError && events.length > 0 && (
          <p className="mb-4 text-sm font-semibold text-ink-soft">{pluralise(events.length, 'event')} found</p>
        )}

        {loadError && (
          <div role="alert" className="rounded-2xl bg-danger/10 p-5 text-danger">
            <p className="font-semibold">{loadError}</p>
            <button type="button" className="btn btn-quiet mt-2 px-0 text-danger underline" onClick={() => load()}>
              Try again
            </button>
          </div>
        )}

        {status === 'loading' && events.length === 0 && !loadError && <p className="text-ink-soft">Loading events…</p>}

        {status === 'idle' && !loadError && events.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl font-bold">
              {activeFilters ? 'No events match these filters.' : 'Nothing on the calendar yet.'}
            </p>
            <p className="mt-1 text-ink-soft">
              {activeFilters ? 'Try a wider date or price range.' : isAdmin ? 'Add the first event to get started.' : 'Check back soon.'}
            </p>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          {events.map((event) => (
            <EventTicket
              key={event.id}
              event={event}
              isAdmin={isAdmin}
              onBook={(e) => setDialog({ type: 'book', event: e })}
              onEdit={(e) => setDialog({ type: 'edit', event: e })}
              onAddSeats={(e) => setDialog({ type: 'seats', event: e })}
              onDelete={(e) => setDialog({ type: 'delete', event: e })}
            />
          ))}
        </div>
      </section>

      {dialog?.type === 'book' && (
        <BookingDialog
          event={dialog.event}
          onClose={closeDialog}
          onConfirm={(tickets) =>
            finish(
              () => api.bookEvent(dialog.event.id, tickets),
              `Booked ${pluralise(tickets, 'ticket')} for ${dialog.event.name}. You'll find them in My bookings.`,
            )
          }
        />
      )}
      {dialog?.type === 'create' && (
        <EventFormDialog onClose={closeDialog} onSubmit={(data) => finish(() => api.createEvent(data), `Added ${data.name}.`)} />
      )}
      {dialog?.type === 'edit' && (
        <EventFormDialog
          event={dialog.event}
          onClose={closeDialog}
          onSubmit={(data) => finish(() => api.updateEvent(dialog.event.id, data), `Saved changes to ${data.name}.`)}
        />
      )}
      {dialog?.type === 'seats' && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={closeDialog}
          onSubmit={(seats) => finish(() => api.addSeats(dialog.event.id, seats), `Added ${pluralise(seats, 'seat')} to ${dialog.event.name}.`)}
        />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          message="The event disappears from the listings. Existing bookings stay in people's booking history."
          confirmLabel="Delete event"
          cancelLabel="Keep event"
          onClose={closeDialog}
          onConfirm={() => finish(() => api.deleteEvent(dialog.event.id), `Deleted ${dialog.event.name}.`)}
        />
      )}

      <Notice message={notice} onDismiss={dismissNotice} />
    </div>
  )
}
