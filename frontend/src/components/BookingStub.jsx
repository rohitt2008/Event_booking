import { formatEventDate, formatPrice } from '../lib/events'
import { categoryStyle } from '../lib/categories'

/** One of the user's bookings, shown as the stub they would keep. */
export default function BookingStub({ booking, onCancel, cancelling = false }) {
  const { event } = booking
  const date = formatEventDate(event.dateTime)
  const style = categoryStyle(event.category)
  const cancelled = booking.status === 'cancelled'

  return (
    <article className={`flex overflow-hidden rounded-2xl bg-white ring-1 ring-line ${cancelled ? 'opacity-70' : ''}`}>
      <div className={`flex w-20 shrink-0 flex-col items-center justify-center py-4 text-white ${cancelled ? 'bg-ink-faint' : style.bg}`}>
        <span className="font-display text-4xl font-extrabold leading-none [font-stretch:75%]">{date.day}</span>
        <span className="font-display font-semibold">{date.month}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5">
        <div className="min-w-0 flex-1 basis-56">
          <h3 className={`text-lg font-bold leading-tight ${cancelled ? 'line-through decoration-2' : ''}`}>{event.name}</h3>
          <p className="text-sm text-ink-soft">{event.venue}</p>
          <p className="text-sm text-ink-faint">{date.full}</p>
        </div>

        <dl className="flex gap-6 text-sm">
          <div>
            <dt className="text-ink-faint">Tickets</dt>
            <dd className="font-semibold">{booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Paid</dt>
            <dd className="font-semibold">{formatPrice(booking.totalPrice)}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Status</dt>
            <dd className={`font-semibold ${cancelled ? 'text-danger' : 'text-success'}`}>{cancelled ? 'Cancelled' : 'Confirmed'}</dd>
          </div>
        </dl>

        {booking.canCancel && (
          <button type="button" className="btn btn-danger ml-auto ring-1 ring-danger/30" disabled={cancelling} onClick={() => onCancel(booking)}>
            {cancelling ? 'Cancelling…' : 'Cancel booking'}
          </button>
        )}
      </div>
    </article>
  )
}
