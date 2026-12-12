const { BookingService } = require('../../src/services/bookingService');
const { InMemoryEventRepository } = require('../../src/repositories/memory/eventRepository');
const { InMemoryBookingRepository } = require('../../src/repositories/memory/bookingRepository');
const { ValidationError, NotFoundError, ForbiddenError, ConflictError } = require('../../src/errors');
const { NOW, daysFromNow, eventInput } = require('../helpers/fixtures');

/** A clock the test can move forward to simulate time passing. */
function movableClock(start = NOW) {
  return {
    current: new Date(start),
    now() {
      return new Date(this.current);
    },
    travelTo(date) {
      this.current = new Date(date);
    },
  };
}

describe('BookingService', () => {
  let events;
  let bookings;
  let clock;
  let service;
  let event;

  const seatsLeft = async () => (await events.findById(event.id)).seatsAvailable;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository();
    clock = movableClock();
    service = new BookingService({ bookingRepository: bookings, eventRepository: events, clock });
    event = await events.create({ ...eventInput({ price: 1500, seatsAvailable: 10 }), dateTime: daysFromNow(7) });
  });

  describe('book', () => {
    it('reduces the seats available by the number of tickets', async () => {
      await service.book('user-1', event.id, 2);

      expect(await seatsLeft()).toBe(8);
    });

    it('stores a confirmed booking with user, event, tickets, total price and booking time', async () => {
      const booking = await service.book('user-1', event.id, 3);

      expect(booking).toMatchObject({
        id: expect.any(String),
        userId: 'user-1',
        eventId: event.id,
        tickets: 3,
        unitPrice: 1500,
        totalPrice: 4500,
        status: 'confirmed',
        bookedAt: NOW,
      });
      expect(await bookings.findById(booking.id)).toMatchObject({ totalPrice: 4500 });
    });

    it('keeps the price at the time of booking even if the event price changes later', async () => {
      const booking = await service.book('user-1', event.id, 2);
      await events.update(event.id, { price: 9999 });

      const [mine] = await service.listForUser('user-1');

      expect(mine.id).toBe(booking.id);
      expect(mine.totalPrice).toBe(3000);
    });

    it('allows booking exactly the remaining seats', async () => {
      await service.book('user-1', event.id, 10);

      expect(await seatsLeft()).toBe(0);
    });

    it.each([0, -1, 1.5, '2', null, undefined])(
      'rejects %p tickets without changing the seats',
      async (tickets) => {
        await expect(service.book('user-1', event.id, tickets)).rejects.toThrow(
          new ValidationError('Tickets must be a whole number of at least 1'),
        );
        expect(await seatsLeft()).toBe(10);
      },
    );

    it('rejects more tickets than seats available without changing the seats', async () => {
      await expect(service.book('user-1', event.id, 11)).rejects.toThrow(
        new ValidationError('Only 10 seats are available for this event'),
      );
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking a sold-out event', async () => {
      await service.book('user-1', event.id, 10);

      await expect(service.book('user-2', event.id, 1)).rejects.toThrow(/sold out/i);
    });

    it('rejects booking an event that has already started', async () => {
      clock.travelTo(daysFromNow(8));

      await expect(service.book('user-1', event.id, 1)).rejects.toThrow(
        new ValidationError('This event has already started and can no longer be booked'),
      );
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking at the exact start time', async () => {
      clock.travelTo(event.dateTime);

      await expect(service.book('user-1', event.id, 1)).rejects.toThrow(/already started/);
    });

    it('throws NotFoundError for an unknown event', async () => {
      await expect(service.book('user-1', 'missing', 1)).rejects.toThrow(NotFoundError);
    });

    it('never oversells when two bookings race for the last seats', async () => {
      const results = await Promise.allSettled([
        service.book('user-1', event.id, 6),
        service.book('user-2', event.id, 6),
      ]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await seatsLeft()).toBe(4);
    });
  });

  describe('listForUser', () => {
    it("returns only the user's bookings, newest first, with event details", async () => {
      const first = await service.book('user-1', event.id, 1);
      clock.travelTo(new Date(NOW.getTime() + 60_000));
      const second = await service.book('user-1', event.id, 2);
      await service.book('user-2', event.id, 1);

      const mine = await service.listForUser('user-1');

      expect(mine.map((b) => b.id)).toEqual([second.id, first.id]);
      expect(mine[0].event).toMatchObject({ name: 'Rock Night', code: 'ROCK-2027', venue: event.venue });
    });

    it('marks which bookings can still be cancelled', async () => {
      const active = await service.book('user-1', event.id, 1);
      const cancelled = await service.book('user-1', event.id, 1);
      await service.cancel('user-1', cancelled.id);

      const mine = await service.listForUser('user-1');
      const byId = Object.fromEntries(mine.map((b) => [b.id, b]));

      expect(byId[active.id].canCancel).toBe(true);
      expect(byId[cancelled.id].canCancel).toBe(false);

      clock.travelTo(daysFromNow(8));
      const later = await service.listForUser('user-1');
      expect(later.find((b) => b.id === active.id).canCancel).toBe(false);
    });

    it('still shows bookings whose event was deleted, using the saved event details', async () => {
      await service.book('user-1', event.id, 1);
      await events.delete(event.id);

      const [booking] = await service.listForUser('user-1');

      expect(booking.event.name).toBe('Rock Night');
    });
  });

  describe('cancel', () => {
    let booking;

    beforeEach(async () => {
      booking = await service.book('user-1', event.id, 4);
    });

    it('marks the booking cancelled and returns its tickets to the event', async () => {
      const cancelled = await service.cancel('user-1', booking.id);

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelledAt).toEqual(NOW);
      expect(await seatsLeft()).toBe(10);
    });

    it('only lets the user who made the booking cancel it', async () => {
      await expect(service.cancel('user-2', booking.id)).rejects.toThrow(
        new ForbiddenError('You can only cancel your own bookings'),
      );
      expect(await seatsLeft()).toBe(6);
    });

    it('cannot cancel the same booking twice', async () => {
      await service.cancel('user-1', booking.id);

      await expect(service.cancel('user-1', booking.id)).rejects.toThrow(
        new ConflictError('This booking is already cancelled'),
      );
      expect(await seatsLeft()).toBe(10);
    });

    it('returns seats only once when two cancellations race', async () => {
      await Promise.allSettled([service.cancel('user-1', booking.id), service.cancel('user-1', booking.id)]);

      expect(await seatsLeft()).toBe(10);
    });

    it('cannot cancel once the event has started', async () => {
      clock.travelTo(daysFromNow(7));

      await expect(service.cancel('user-1', booking.id)).rejects.toThrow(
        new ValidationError('Bookings cannot be cancelled once the event has started'),
      );
      expect((await bookings.findById(booking.id)).status).toBe('confirmed');
    });

    it('throws NotFoundError for an unknown booking', async () => {
      await expect(service.cancel('user-1', 'missing')).rejects.toThrow(NotFoundError);
    });
  });
});
