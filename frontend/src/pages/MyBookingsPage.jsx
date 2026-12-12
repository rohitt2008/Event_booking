import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BookingStub from '../components/BookingStub'
import ConfirmDialog from '../components/ConfirmDialog'
import Notice from '../components/Notice'
import { useAuth } from '../context/AuthContext'

/** The signed-in user's bookings, newest first, with cancellation. */
export default function MyBookingsPage() {
  const { api } = useAuth()
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState(null)
  const [toCancel, setToCancel] = useState(null)
  const [notice, setNotice] = useState(null)

  const load = useCallback(async () => {
    try {
      setBookings(await api.listMyBookings())
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }, [api])

  useEffect(() => {
    load()
  }, [load])

  const dismissNotice = useCallback(() => setNotice(null), [])

  async function cancel() {
    await api.cancelBooking(toCancel.id)
    const seats = toCancel.tickets === 1 ? '1 seat was' : `${toCancel.tickets} seats were`
    setToCancel(null)
    setNotice(`Booking cancelled. ${seats} released.`)
    await load()
  }

  const upcoming = bookings?.filter((b) => b.canCancel) ?? []
  const past = bookings?.filter((b) => !b.canCancel) ?? []

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
      <header className="pt-10 pb-6">
        <h1 className="text-5xl font-extrabold leading-none [font-stretch:80%] sm:text-6xl">My bookings</h1>
        <p className="mt-2 text-ink-soft">You can cancel a booking any time before the event starts.</p>
      </header>

      {error && (
        <p role="alert" className="rounded-2xl bg-danger/10 p-5 font-semibold text-danger">{error}</p>
      )}
      {!bookings && !error && <p className="text-ink-soft">Loading your bookings…</p>}

      {bookings?.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
          <p className="font-display text-2xl font-bold">You haven&apos;t booked anything yet.</p>
          <Link to="/" className="btn btn-primary mt-4">Browse events</Link>
        </div>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming-heading">
          <h2 id="upcoming-heading" className="mb-3 text-xl font-bold">Coming up</h2>
          <div className="space-y-3">
            {upcoming.map((b) => (
              <BookingStub key={b.id} booking={b} onCancel={setToCancel} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section aria-labelledby="history-heading" className="mt-10">
          <h2 id="history-heading" className="mb-3 text-xl font-bold">Cancelled and past</h2>
          <div className="space-y-3">
            {past.map((b) => (
              <BookingStub key={b.id} booking={b} onCancel={setToCancel} />
            ))}
          </div>
        </section>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${toCancel.tickets === 1 ? 'ticket' : `${toCancel.tickets} tickets`} for ${toCancel.event.name} will be released for others to book.`}
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          onClose={() => setToCancel(null)}
          onConfirm={cancel}
        />
      )}

      <Notice message={notice} onDismiss={dismissNotice} />
    </div>
  )
}
