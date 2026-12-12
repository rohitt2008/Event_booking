import { useState } from 'react'
import Modal from './Modal'
import { formatEventDate, formatPrice } from '../lib/events'

function quantityError(quantity, seatsAvailable) {
  if (!Number.isInteger(quantity) || quantity < 1) return 'Choose at least 1 ticket.'
  if (quantity > seatsAvailable) {
    return seatsAvailable === 1 ? 'Only 1 seat is available.' : `Only ${seatsAvailable} seats are available.`
  }
  return null
}

/** Lets the user pick how many tickets to book and confirms the booking. */
export default function BookingDialog({ event, onConfirm, onClose }) {
  const [value, setValue] = useState('1')
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)

  const quantity = Number(value)
  const error = quantityError(quantity, event.seatsAvailable)
  const total = error ? 0 : Math.round(event.price * quantity * 100) / 100

  const step = (delta) => {
    const next = Math.min(Math.max((Number.isInteger(quantity) ? quantity : 1) + delta, 1), event.seatsAvailable)
    setValue(String(next))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (error) return
    setSubmitting(true)
    setServerError(null)
    try {
      await onConfirm(quantity)
    } catch (err) {
      setServerError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <p className="text-ink-soft">
        {event.venue}
        <br />
        {formatEventDate(event.dateTime).full}
      </p>

      <form onSubmit={handleSubmit} className="mt-5" noValidate>
        <label htmlFor="ticket-quantity" className="label">
          Tickets
        </label>
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-quiet size-11 p-0 text-xl ring-1 ring-line" aria-label="Remove a ticket" disabled={quantity <= 1} onClick={() => step(-1)}>
            −
          </button>
          <input
            id="ticket-quantity"
            type="number"
            min="1"
            max={event.seatsAvailable}
            step="1"
            inputMode="numeric"
            className="field w-20 text-center text-lg font-semibold"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby="ticket-help"
          />
          <button type="button" className="btn btn-quiet size-11 p-0 text-xl ring-1 ring-line" aria-label="Add a ticket" disabled={quantity >= event.seatsAvailable} onClick={() => step(1)}>
            +
          </button>
          <span className="ml-auto text-right">
            <span className="block text-sm text-ink-faint">Total</span>
            <span className="font-display text-2xl font-bold">{formatPrice(total)}</span>
          </span>
        </div>
        <p id="ticket-help" className={`mt-2 text-sm ${error ? 'text-danger' : 'text-ink-faint'}`}>
          {error || `${formatPrice(event.price)} each. ${event.seatsAvailable} available.`}
        </p>

        {serverError && (
          <p role="alert" className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {serverError}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={Boolean(error) || submitting}>
            {submitting ? 'Booking…' : `Confirm booking for ${formatPrice(total)}`}
          </button>
        </div>
      </form>
    </Modal>
  )
}
