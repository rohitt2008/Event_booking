const { randomUUID } = require('crypto');

/** In-memory booking store with the same contract as the Mongo repository. */
class InMemoryBookingRepository {
  constructor() {
    this.bookings = new Map();
  }

  async create(data) {
    const booking = { ...data, id: randomUUID() };
    this.bookings.set(booking.id, booking);
    return copy(booking);
  }

  async findById(id) {
    return copy(this.bookings.get(id));
  }

  /** Newest booking first. */
  async findByUser(userId) {
    return [...this.bookings.values()]
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt - a.bookedAt)
      .map(copy);
  }

  /** Flips confirmed -> cancelled in one step; returns null if it was not confirmed. */
  async cancelIfConfirmed(id, cancelledAt) {
    const booking = this.bookings.get(id);
    if (!booking || booking.status !== 'confirmed') return null;
    booking.status = 'cancelled';
    booking.cancelledAt = new Date(cancelledAt);
    return copy(booking);
  }

  async delete(id) {
    return this.bookings.delete(id);
  }
}

function copy(booking) {
  return booking ? structuredClone(booking) : null;
}

module.exports = { InMemoryBookingRepository };
