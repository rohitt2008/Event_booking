const { ValidationError, NotFoundError, ForbiddenError, ConflictError } = require('../errors');
const { isWholeNumber } = require('../domain/eventRules');

/** Booking tickets for events and cancelling those bookings. */
class BookingService {
  constructor({ bookingRepository, eventRepository, clock = { now: () => new Date() } }) {
    this.bookings = bookingRepository;
    this.events = eventRepository;
    this.clock = clock;
  }

  async book(userId, eventId, tickets) {
    if (!isWholeNumber(tickets, 1)) {
      throw new ValidationError('Tickets must be a whole number of at least 1');
    }

    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');

    const now = this.clock.now();
    if (hasStarted(event, now)) {
      throw new ValidationError('This event has already started and can no longer be booked');
    }
    ensureEnoughSeats(event.seatsAvailable, tickets);

    // The repository only takes the seats if they are still there, so two
    // simultaneous bookings can never push seatsAvailable below zero.
    const updated = await this.events.decrementSeatsIfAvailable(eventId, tickets);
    if (!updated) {
      const latest = await this.events.findById(eventId);
      ensureEnoughSeats(latest?.seatsAvailable ?? 0, tickets);
      throw new ConflictError('Seats changed while booking, please try again');
    }

    try {
      return await this.bookings.create({
        userId,
        eventId,
        tickets,
        unitPrice: event.price,
        totalPrice: roundMoney(event.price * tickets),
        status: 'confirmed',
        bookedAt: now,
        event: snapshotOf(event),
      });
    } catch (error) {
      // Give the seats back if the booking could not be saved.
      await this.events.incrementSeats(eventId, tickets);
      throw error;
    }
  }

  /** The user's bookings, newest first, each with a canCancel flag for the UI. */
  async listForUser(userId) {
    const now = this.clock.now();
    const bookings = await this.bookings.findByUser(userId);
    return Promise.all(
      bookings.map(async (booking) => {
        const liveEvent = await this.events.findById(booking.eventId);
        const event = liveEvent ? snapshotOf(liveEvent) : booking.event;
        return {
          ...booking,
          event,
          canCancel: booking.status === 'confirmed' && !hasStarted(event, now),
        };
      }),
    );
  }

  async cancel(userId, bookingId) {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
    if (booking.status === 'cancelled') throw new ConflictError('This booking is already cancelled');

    const now = this.clock.now();
    const event = (await this.events.findById(booking.eventId)) || booking.event;
    if (hasStarted(event, now)) {
      throw new ValidationError('Bookings cannot be cancelled once the event has started');
    }

    // Atomic confirmed -> cancelled, so a double click cannot return seats twice.
    const cancelled = await this.bookings.cancelIfConfirmed(bookingId, now);
    if (!cancelled) throw new ConflictError('This booking is already cancelled');

    await this.events.incrementSeats(booking.eventId, booking.tickets);
    return cancelled;
  }
}

function hasStarted(event, now) {
  return new Date(event.dateTime).getTime() <= now.getTime();
}

function ensureEnoughSeats(seatsAvailable, tickets) {
  if (seatsAvailable === 0) throw new ValidationError('This event is sold out');
  if (tickets > seatsAvailable) {
    throw new ValidationError(`Only ${seatsAvailable} seats are available for this event`);
  }
}

function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

/** Event details copied onto the booking so it still makes sense if the event is deleted. */
function snapshotOf({ id, code, name, venue, category, dateTime }) {
  return { id, code, name, venue, category, dateTime: new Date(dateTime) };
}

module.exports = { BookingService };
