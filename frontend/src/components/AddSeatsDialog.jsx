import { useState } from 'react'
import Modal from './Modal'

/** Admins top up the seats available for an event. */
export default function AddSeatsDialog({ event, onSubmit, onClose }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const seats = Number(value)
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(seats)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <p className="text-ink-soft">{event.seatsAvailable} seats are available right now.</p>
        <label htmlFor="seats" className="label mt-4">Seats to add</label>
        <input id="seats" type="number" min="1" step="1" inputMode="numeric" className="field" value={value} onChange={(e) => setValue(e.target.value)} />
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Adding…' : 'Add seats'}</button>
        </div>
      </form>
    </Modal>
  )
}
