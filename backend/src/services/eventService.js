const { ConflictError, NotFoundError, ValidationError } = require('../errors');
const rules = require('../domain/eventRules');

/** Fields an admin may set on an event, each paired with its validator. */
const FIELD_VALIDATORS = {
  code: (value) => rules.normaliseCode(value),
  name: (value) => rules.requireText(value, 'Name'),
  venue: (value) => rules.requireText(value, 'Venue'),
  category: (value) => rules.requireCategory(value),
  dateTime: (value, now) => rules.requireFutureDate(value, now),
  price: (value) => rules.requirePrice(value),
  seatsAvailable: (value) => rules.requireSeats(value),
  description: (value) => (typeof value === 'string' ? value.trim() : ''),
};

const REQUIRED_FIELDS = ['code', 'name', 'venue', 'category', 'dateTime', 'price', 'seatsAvailable'];

/** Event management (admin) and discovery (everyone). */
class EventService {
  constructor({ eventRepository, clock = { now: () => new Date() } }) {
    this.events = eventRepository;
    this.clock = clock;
  }

  async create(input = {}) {
    const data = this.validateFields(input, REQUIRED_FIELDS);
    await this.ensureCodeIsFree(data.code);
    return this.events.create(data);
  }

  async update(id, input = {}) {
    await this.getById(id);
    const fieldsSupplied = Object.keys(FIELD_VALIDATORS).filter((field) => input[field] !== undefined);
    const changes = this.validateFields(input, fieldsSupplied);
    if (changes.code) await this.ensureCodeIsFree(changes.code, id);
    return this.events.update(id, changes);
  }

  async delete(id) {
    const deleted = await this.events.delete(id);
    if (!deleted) throw new NotFoundError('Event not found');
  }

  async getById(id) {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  listUpcoming() {
    return this.events.find({ startsAfter: this.clock.now() });
  }

  /** Searches upcoming events. All filters are optional and combined with AND. */
  async search(filters = {}) {
    const criteria = { startsAfter: this.clock.now() };

    if (filters.name) criteria.nameContains = String(filters.name).trim();
    if (filters.venue) criteria.venueContains = String(filters.venue).trim();
    if (filters.category) criteria.category = rules.requireCategory(filters.category);
    if (filters.from) criteria.from = rules.parseDate(filters.from, 'Start date');
    if (filters.to) criteria.to = rules.parseRangeEnd(filters.to);

    criteria.minPrice = rules.parseOptionalNumber(filters.minPrice, 'Minimum price');
    criteria.maxPrice = rules.parseOptionalNumber(filters.maxPrice, 'Maximum price');

    if (criteria.minPrice !== undefined && criteria.maxPrice !== undefined && criteria.minPrice > criteria.maxPrice) {
      throw new ValidationError('Minimum price cannot be greater than maximum price');
    }
    if (criteria.from && criteria.to && criteria.from > criteria.to) {
      throw new ValidationError('Start date cannot be after end date');
    }
    return this.events.find(criteria);
  }

  async addSeats(id, seats) {
    if (!rules.isWholeNumber(seats, 1)) {
      throw new ValidationError('Seats to add must be a whole number of at least 1');
    }
    const updated = await this.events.incrementSeats(id, seats);
    if (!updated) throw new NotFoundError('Event not found');
    return updated;
  }

  validateFields(input, fields) {
    const now = this.clock.now();
    return Object.fromEntries(fields.map((field) => [field, FIELD_VALIDATORS[field](input[field], now)]));
  }

  async ensureCodeIsFree(code, ownId) {
    const existing = await this.events.findByCode(code);
    if (existing && existing.id !== ownId) {
      throw new ConflictError(`An event with code ${code} already exists`);
    }
  }
}

module.exports = { EventService };
