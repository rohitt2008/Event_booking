/**
 * Behaviour every repository implementation must share. The same specs run
 * against the in-memory repositories (fast unit suite) and the Mongo
 * repositories (integration suite), so the in-memory doubles used by the API
 * tests are guaranteed to behave like the real database.
 */
const { daysFromNow, eventInput } = require('../helpers/fixtures');

function eventData(overrides = {}) {
  const { dateTime, ...rest } = eventInput(overrides);
  return { ...rest, dateTime: new Date(overrides.dateTime || dateTime) };
}

function userRepositoryContract(makeRepository) {
  describe('user repository contract', () => {
    let users;
    beforeEach(async () => {
      users = await makeRepository();
    });

    it('creates a user with a string id and finds it by email and id', async () => {
      const created = await users.create({ name: 'A', email: 'a@example.com', passwordHash: 'h', role: 'user' });

      expect(created.id).toEqual(expect.any(String));
      expect(await users.findByEmail('a@example.com')).toMatchObject({ id: created.id, passwordHash: 'h' });
      expect(await users.findById(created.id)).toMatchObject({ email: 'a@example.com', role: 'user' });
    });

    it('returns null for unknown users, including malformed ids', async () => {
      expect(await users.findByEmail('none@example.com')).toBeNull();
      expect(await users.findById('not-an-id')).toBeNull();
    });
  });
}

function eventRepositoryContract(makeRepository) {
  describe('event repository contract', () => {
    let events;
    beforeEach(async () => {
      events = await makeRepository();
    });

    it('creates an event and reads it back by id and by code', async () => {
      const created = await events.create(eventData());

      expect(created).toMatchObject({ id: expect.any(String), code: 'ROCK-2027', seatsAvailable: 100 });
      expect(created.dateTime).toBeInstanceOf(Date);
      expect(await events.findById(created.id)).toMatchObject({ code: 'ROCK-2027' });
      expect(await events.findByCode('ROCK-2027')).toMatchObject({ id: created.id });
    });

    it('returns null for unknown or malformed ids', async () => {
      expect(await events.findById('not-an-id')).toBeNull();
      expect(await events.findByCode('NOPE')).toBeNull();
      expect(await events.update('not-an-id', { name: 'x' })).toBeNull();
      expect(await events.incrementSeats('not-an-id', 1)).toBeNull();
      expect(await events.decrementSeatsIfAvailable('not-an-id', 1)).toBeNull();
      expect(await events.delete('not-an-id')).toBe(false);
    });

    it('updates fields and deletes events', async () => {
      const created = await events.create(eventData());

      expect(await events.update(created.id, { price: 10 })).toMatchObject({ price: 10, name: 'Rock Night' });
      expect(await events.delete(created.id)).toBe(true);
      expect(await events.findById(created.id)).toBeNull();
    });

    it('finds events by criteria, soonest first', async () => {
      await events.create(eventData({ code: 'A', name: 'Rock (Live)', venue: 'Delhi', category: 'concert', price: 100, dateTime: daysFromNow(5) }));
      await events.create(eventData({ code: 'B', name: 'Tech Talk', venue: 'Pune', category: 'conference', price: 900, dateTime: daysFromNow(2) }));
      await events.create(eventData({ code: 'C', name: 'Old Rock', venue: 'Delhi', category: 'concert', price: 100, dateTime: daysFromNow(-2) }));

      const codes = async (criteria) => (await events.find(criteria)).map((e) => e.code);

      expect(await codes({})).toEqual(['C', 'B', 'A']);
      expect(await codes({ startsAfter: daysFromNow(0) })).toEqual(['B', 'A']);
      // Regex characters in user input are treated literally.
      expect(await codes({ nameContains: 'rock (live' })).toEqual(['A']);
      expect(await codes({ venueContains: 'del', startsAfter: daysFromNow(0) })).toEqual(['A']);
      expect(await codes({ category: 'conference' })).toEqual(['B']);
      expect(await codes({ minPrice: 500 })).toEqual(['B']);
      expect(await codes({ maxPrice: 100, from: daysFromNow(0) })).toEqual(['A']);
      expect(await codes({ from: daysFromNow(2), to: daysFromNow(2) })).toEqual(['B']);
    });

    it('increments seats and only decrements when enough remain', async () => {
      const created = await events.create(eventData({ seatsAvailable: 3 }));

      expect((await events.incrementSeats(created.id, 2)).seatsAvailable).toBe(5);
      expect((await events.decrementSeatsIfAvailable(created.id, 5)).seatsAvailable).toBe(0);
      expect(await events.decrementSeatsIfAvailable(created.id, 1)).toBeNull();
      expect((await events.findById(created.id)).seatsAvailable).toBe(0);
    });
  });
}

function bookingRepositoryContract(makeRepository) {
  describe('booking repository contract', () => {
    let bookings;
    const eventId = '64b7f0000000000000000001';

    const bookingData = (overrides = {}) => ({
      userId: '64b7f00000000000000000aa',
      eventId,
      tickets: 2,
      unitPrice: 100,
      totalPrice: 200,
      status: 'confirmed',
      bookedAt: daysFromNow(0),
      event: { id: eventId, code: 'X', name: 'X', venue: 'V', category: 'concert', dateTime: daysFromNow(3) },
      ...overrides,
    });

    beforeEach(async () => {
      bookings = await makeRepository();
    });

    it('creates bookings and lists a user\'s bookings newest first', async () => {
      const older = await bookings.create(bookingData({ bookedAt: daysFromNow(-1) }));
      const newer = await bookings.create(bookingData());
      await bookings.create(bookingData({ userId: '64b7f00000000000000000bb' }));

      const mine = await bookings.findByUser('64b7f00000000000000000aa');

      expect(mine.map((b) => b.id)).toEqual([newer.id, older.id]);
      expect(mine[0]).toMatchObject({ eventId, tickets: 2, totalPrice: 200, status: 'confirmed' });
      expect(mine[0].userId).toBe('64b7f00000000000000000aa');
      expect(mine[0].event.name).toBe('X');
      expect(await bookings.findById(newer.id)).toMatchObject({ id: newer.id });
      expect(await bookings.findById('not-an-id')).toBeNull();
    });

    it('cancels a confirmed booking exactly once', async () => {
      const booking = await bookings.create(bookingData());

      const cancelled = await bookings.cancelIfConfirmed(booking.id, daysFromNow(0));

      expect(cancelled).toMatchObject({ status: 'cancelled', cancelledAt: daysFromNow(0) });
      expect(await bookings.cancelIfConfirmed(booking.id, daysFromNow(0))).toBeNull();
      expect(await bookings.cancelIfConfirmed('not-an-id', daysFromNow(0))).toBeNull();
    });
  });
}

module.exports = { userRepositoryContract, eventRepositoryContract, bookingRepositoryContract };
