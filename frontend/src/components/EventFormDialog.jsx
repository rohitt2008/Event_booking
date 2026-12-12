import { useState } from 'react'
import Modal from './Modal'
import { CATEGORIES, toDateTimeLocal } from '../lib/events'
import { categoryStyle } from '../lib/categories'

const EMPTY = { code: '', name: '', venue: '', category: '', dateTime: '', price: '', seatsAvailable: '', description: '' }

function toForm(event) {
  if (!event) return EMPTY
  return {
    ...EMPTY,
    ...event,
    dateTime: toDateTimeLocal(event.dateTime),
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
    description: event.description || '',
  }
}

/** Create or edit an event (admins). Leaving `event` out creates a new one. */
export default function EventFormDialog({ event, onSubmit, onClose }) {
  const isEdit = Boolean(event)
  const [form, setForm] = useState(() => toForm(event))
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.dateTime) {
      setError('Choose a date and time.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        price: Number(form.price),
        seatsAvailable: Number(form.seatsAvailable),
        description: form.description.trim(),
      })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const field = (id, label, { wide = false, ...inputProps } = {}) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} className="field" value={form[id]} onChange={update(id)} required {...inputProps} />
    </div>
  )

  return (
    <Modal title={isEdit ? `Edit ${event.name}` : 'Add event'} onClose={onClose} width="max-w-2xl">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {field('code', 'Event code', { placeholder: 'e.g. JAZZ-MUM-24', autoCapitalize: 'characters' })}
        {field('name', 'Name')}
        {field('venue', 'Venue', { wide: true, placeholder: 'Venue, city' })}
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" className="field" value={form.category} onChange={update('category')} required>
            <option value="" disabled>Choose a category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{categoryStyle(c).label}</option>
            ))}
          </select>
        </div>
        {field('dateTime', 'Date and time', { type: 'datetime-local' })}
        {field('price', 'Ticket price (₹)', { type: 'number', min: '0', step: '0.01', inputMode: 'decimal' })}
        {field('seatsAvailable', 'Seats available', { type: 'number', min: '0', step: '1', inputMode: 'numeric' })}
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">Description (optional)</label>
          <textarea id="description" rows={3} className="field" value={form.description} onChange={update('description')} />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">{error}</p>
        )}

        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Add event'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
