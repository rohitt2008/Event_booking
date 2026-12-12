import { bookingAvailability, formatEventDate, formatPrice } from '../lib/events'
import { categoryStyle } from '../lib/categories'

const seatsLabel = (seats) => (seats === 1 ? '1 seat left' : `${seats} seats left`)

/** One event, drawn as a ticket with a tear-off stub showing the date. */
export default function EventTicket({ event, now = new Date(), isAdmin = false, onBook, onEdit, onAddSeats, onDelete }) {
  const { canBook, reason } = bookingAvailability(event, now)
  const style = categoryStyle(event.category)
  const date = formatEventDate(event.dateTime)

  return (
    <article className="grid grid-cols-[1fr_auto] overflow-visible rounded-2xl bg-white ring-1 ring-line">
      <div className="flex min-w-0 flex-col gap-3 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className={`size-2.5 rounded-full ${style.bg}`} aria-hidden="true" />
          <span className={style.text}>{style.label}</span>
          <span className="ml-auto font-normal text-ink-faint">{event.code}</span>
        </div>

        <div>
          <h3 className="text-xl font-bold leading-tight text-ink">{event.name}</h3>
          <p className="mt-1 text-ink-soft">{event.venue}</p>
          <p className="text-sm text-ink-faint">{date.full}</p>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="font-display text-2xl font-bold">{formatPrice(event.price)}</span>
          <button type="button" className="btn btn-primary min-w-24" disabled={!canBook} onClick={() => onBook(event)}>
            {canBook ? 'Book' : reason}
          </button>
        </div>

        {isAdmin && (
          <div className="-mx-2 -mb-2 flex flex-wrap gap-1 border-t border-line pt-2 text-sm">
            <button type="button" className="btn btn-quiet px-2 py-1 text-sm" aria-label={`Edit ${event.name}`} onClick={() => onEdit(event)}>
              Edit
            </button>
            <button type="button" className="btn btn-quiet px-2 py-1 text-sm" aria-label={`Add seats to ${event.name}`} onClick={() => onAddSeats(event)}>
              Add seats
            </button>
            <button type="button" className="btn btn-danger px-2 py-1 text-sm" aria-label={`Delete ${event.name}`} onClick={() => onDelete(event)}>
              Delete
            </button>
          </div>
        )}
      </div>

      <div className={`ticket-seam relative flex w-24 flex-col items-center justify-center rounded-r-2xl px-2 py-4 text-center text-white sm:w-28 ${style.bg}`}>
        <span className="text-sm font-semibold opacity-90">{date.weekday}</span>
        <span className="font-display text-5xl font-extrabold leading-none [font-stretch:75%]">{date.day}</span>
        <span className="font-display text-lg font-semibold">{date.month}</span>
        <span className="mt-1 text-xs opacity-90">{date.time}</span>
        <span className="mt-3 text-xs font-semibold">{event.seatsAvailable > 0 ? seatsLabel(event.seatsAvailable) : 'No seats left'}</span>
        {event.seatsAvailable === 0 && (
          <span className="stamp absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-white/95 text-base text-danger" aria-hidden="true">
            Sold out
          </span>
        )}
      </div>
    </article>
  )
}
