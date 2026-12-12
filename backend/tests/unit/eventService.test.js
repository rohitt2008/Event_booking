const { EventService } = require('../../src/services/eventService');
const { InMemoryEventRepository } = require('../../src/repositories/memory/eventRepository');
const { ValidationError, ConflictError, NotFoundError } = require('../../src/errors');
const { fixedClock, daysFromNow, eventInput } = require('../helpers/fixtures');

describe('EventService', () => {
  let events;
  let service;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    service = new EventService({ eventRepository: events, clock: fixedClock() });
  });

  describe('create', () => {
    it('stores a valid event and assigns it an id', async () => {
      const created = await service.create(eventInput());

      expect(created).toMatchObject({
        id: expect.any(String),
        code: 'ROCK-2027',
        name: 'Rock Night',
        category: 'concert',
        price: 1500,
        seatsAvailable: 100,
      });
      expect(created.dateTime).toEqual(new Date(eventInput().dateTime));
    });

    it('normalises the event code to trimmed upper case', async () => {
      const created = await service.create(eventInput({ code: '  rock-2027 ' }));

      expect(created.code).toBe('ROCK-2027');
    });

    it('rejects a duplicate event code, ignoring case', async () => {
      await service.create(eventInput({ code: 'ROCK-2027' }));

      await expect(service.create(eventInput({ code: 'rock-2027', name: 'Other' }))).rejects.toThrow(
        new ConflictError('An event with code ROCK-2027 already exists'),
      );
    });

    it.each([
      ['code', { code: '' }, /code/i],
      ['name', { name: '   ' }, /name/i],
      ['venue', { venue: undefined }, /venue/i],
      ['category', { category: 'circus' }, /category/i],
      ['date', { dateTime: 'not-a-date' }, /date/i],
      ['past date', { dateTime: daysFromNow(-1).toISOString() }, /future/i],
      ['negative price', { price: -5 }, /price/i],
      ['non-numeric price', { price: 'free' }, /price/i],
      ['fractional seats', { seatsAvailable: 2.5 }, /seats/i],
      ['negative seats', { seatsAvailable: -1 }, /seats/i],
    ])('rejects an invalid %s', async (_label, override, message) => {
      await expect(service.create(eventInput(override))).rejects.toThrow(ValidationError);
      await expect(service.create(eventInput(override))).rejects.toThrow(message);
    });
  });

  describe('update', () => {
    it('changes only the supplied fields', async () => {
      const event = await service.create(eventInput());

      const updated = await service.update(event.id, { price: 999, venue: 'New Venue' });

      expect(updated).toMatchObject({ price: 999, venue: 'New Venue', name: 'Rock Night' });
    });

    it('allows an event to keep its own code', async () => {
      const event = await service.create(eventInput());

      await expect(service.update(event.id, { code: 'rock-2027' })).resolves.toMatchObject({
        code: 'ROCK-2027',
      });
    });

    it("rejects changing the code to another event's code", async () => {
      await service.create(eventInput({ code: 'TAKEN' }));
      const event = await service.create(eventInput({ code: 'MINE' }));

      await expect(service.update(event.id, { code: 'taken' })).rejects.toThrow(ConflictError);
    });

    it('validates the supplied fields', async () => {
      const event = await service.create(eventInput());

      await expect(service.update(event.id, { category: 'circus' })).rejects.toThrow(ValidationError);
    });

    it('throws NotFoundError for an unknown event', async () => {
      await expect(service.update('missing', { name: 'x' })).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('removes the event', async () => {
      const event = await service.create(eventInput());

      await service.delete(event.id);

      await expect(service.getById(event.id)).rejects.toThrow(NotFoundError);
    });

    it('throws NotFoundError for an unknown event', async () => {
      await expect(service.delete('missing')).rejects.toThrow(NotFoundError);
    });
  });

  describe('listUpcoming', () => {
    it('returns only future events, soonest first', async () => {
      await service.create(eventInput({ code: 'LATER', dateTime: daysFromNow(20).toISOString() }));
      await service.create(eventInput({ code: 'SOON', dateTime: daysFromNow(2).toISOString() }));
      // Simulate an event whose date has since passed.
      await events.create({ ...eventInput({ code: 'PAST' }), dateTime: daysFromNow(-3) });

      const upcoming = await service.listUpcoming();

      expect(upcoming.map((e) => e.code)).toEqual(['SOON', 'LATER']);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await service.create(
        eventInput({ code: 'ROCK', name: 'Rock Night', venue: 'Delhi Arena', category: 'concert', price: 1500, dateTime: daysFromNow(10).toISOString() }),
      );
      await service.create(
        eventInput({ code: 'JS', name: 'JS Conf India', venue: 'Bengaluru Expo', category: 'conference', price: 4000, dateTime: daysFromNow(40).toISOString() }),
      );
      await service.create(
        eventInput({ code: 'IPL', name: 'IPL Final', venue: 'Wankhede, Mumbai', category: 'sports', price: 2500, dateTime: daysFromNow(60).toISOString() }),
      );
      await events.create({ ...eventInput({ code: 'OLD', name: 'Old Rock Show' }), dateTime: daysFromNow(-5) });
    });

    const codes = (results) => results.map((e) => e.code);

    it('matches name case-insensitively and ignores past events', async () => {
      expect(codes(await service.search({ name: 'rock' }))).toEqual(['ROCK']);
    });

    it('matches part of the venue', async () => {
      expect(codes(await service.search({ venue: 'mumbai' }))).toEqual(['IPL']);
    });

    it('filters by category', async () => {
      expect(codes(await service.search({ category: 'conference' }))).toEqual(['JS']);
    });

    it('filters by date range (inclusive)', async () => {
      const results = await service.search({
        from: daysFromNow(10).toISOString(),
        to: daysFromNow(40).toISOString(),
      });
      expect(codes(results)).toEqual(['ROCK', 'JS']);
    });

    it('filters by price range (inclusive)', async () => {
      expect(codes(await service.search({ minPrice: '1500', maxPrice: '2500' }))).toEqual(['ROCK', 'IPL']);
    });

    it('combines filters', async () => {
      expect(codes(await service.search({ category: 'sports', maxPrice: 2000 }))).toEqual([]);
    });

    it('returns every upcoming event when no filters are given', async () => {
      expect(codes(await service.search({}))).toEqual(['ROCK', 'JS', 'IPL']);
    });

    it.each([
      [{ minPrice: 'abc' }, /price/i],
      [{ from: 'yesterday-ish' }, /date/i],
      [{ minPrice: 100, maxPrice: 50 }, /price/i],
      [{ category: 'circus' }, /category/i],
    ])('rejects invalid filters %#', async (filters, message) => {
      await expect(service.search(filters)).rejects.toThrow(message);
    });
  });

  describe('addSeats', () => {
    it('increases the seats available', async () => {
      const event = await service.create(eventInput({ seatsAvailable: 10 }));

      const updated = await service.addSeats(event.id, 50);

      expect(updated.seatsAvailable).toBe(60);
    });

    it.each([0, -3, 1.5, '10', null])('rejects %p as a seat count', async (seats) => {
      const event = await service.create(eventInput({ seatsAvailable: 10 }));

      await expect(service.addSeats(event.id, seats)).rejects.toThrow(ValidationError);
      expect((await service.getById(event.id)).seatsAvailable).toBe(10);
    });

    it('throws NotFoundError for an unknown event', async () => {
      await expect(service.addSeats('missing', 5)).rejects.toThrow(NotFoundError);
    });
  });
});
