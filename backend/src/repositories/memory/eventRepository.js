const { randomUUID } = require('crypto');

const contains = (text, fragment) => text.toLowerCase().includes(fragment.toLowerCase());

/** Returns true when an event satisfies every criterion that is set. */
function matches(event, c) {
  const time = event.dateTime.getTime();
  return (
    (!c.startsAfter || time > c.startsAfter.getTime()) &&
    (!c.from || time >= c.from.getTime()) &&
    (!c.to || time <= c.to.getTime()) &&
    (!c.nameContains || contains(event.name, c.nameContains)) &&
    (!c.venueContains || contains(event.venue, c.venueContains)) &&
    (!c.category || event.category === c.category) &&
    (c.minPrice === undefined || event.price >= c.minPrice) &&
    (c.maxPrice === undefined || event.price <= c.maxPrice)
  );
}

/**
 * In-memory event store with the same contract as the Mongo repository.
 * Returned objects are copies so callers cannot mutate stored state.
 */
class InMemoryEventRepository {
  constructor() {
    this.events = new Map();
  }

  async create(data) {
    const event = { description: '', ...data, dateTime: new Date(data.dateTime), id: randomUUID() };
    this.events.set(event.id, event);
    return copy(event);
  }

  async findById(id) {
    return copy(this.events.get(id));
  }

  async findByCode(code) {
    return copy([...this.events.values()].find((e) => e.code === code));
  }

  async find(criteria = {}) {
    return [...this.events.values()]
      .filter((event) => matches(event, criteria))
      .sort((a, b) => a.dateTime - b.dateTime)
      .map(copy);
  }

  async update(id, changes) {
    const event = this.events.get(id);
    if (!event) return null;
    Object.assign(event, changes);
    return copy(event);
  }

  async delete(id) {
    return this.events.delete(id);
  }

  async incrementSeats(id, seats) {
    return this.update(id, { seatsAvailable: (this.events.get(id)?.seatsAvailable ?? 0) + seats });
  }

  /** Takes seats only if enough remain; returns null otherwise (mirrors Mongo's atomic update). */
  async decrementSeatsIfAvailable(id, seats) {
    const event = this.events.get(id);
    if (!event || event.seatsAvailable < seats) return null;
    event.seatsAvailable -= seats;
    return copy(event);
  }
}

function copy(event) {
  return event ? { ...event, dateTime: new Date(event.dateTime) } : null;
}

module.exports = { InMemoryEventRepository };
