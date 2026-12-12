const request = require('supertest');
const { createTestContext } = require('../helpers/testContext');
const { eventInput } = require('../helpers/fixtures');

describe('Bookings API', () => {
  let ctx;
  let admin;
  let alice;
  let bob;
  let event;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = (await ctx.signIn('admin')).auth;
    alice = (await ctx.signIn('user', 'alice@example.com')).auth;
    bob = (await ctx.signIn('user', 'bob@example.com')).auth;
    ({ body: event } = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(eventInput({ price: 500, seatsAvailable: 5 })));
  });

  const book = (auth, tickets, eventId = event.id) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send({ tickets });

  const seatsLeft = async () =>
    (await request(ctx.app).get(`/api/events/${event.id}`).set('Authorization', alice)).body.seatsAvailable;

  describe('POST /api/events/:id/book', () => {
    it('books tickets and reduces the seats available', async () => {
      const res = await book(alice, 2);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ tickets: 2, totalPrice: 1000, status: 'confirmed' });
      expect(await seatsLeft()).toBe(3);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

      expect(res.status).toBe(401);
    });

    it('returns 400 and keeps the seats for an invalid ticket count', async () => {
      const res = await book(alice, 0);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/whole number of at least 1/);
      expect(await seatsLeft()).toBe(5);
    });

    it('returns 400 and keeps the seats when asking for too many tickets', async () => {
      const res = await book(alice, 6);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Only 5 seats are available for this event');
      expect(await seatsLeft()).toBe(5);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await book(alice, 1, 'missing');

      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("lists only the signed-in user's bookings", async () => {
      await book(alice, 1);
      await book(bob, 2);

      const res = await request(ctx.app).get('/api/bookings/me').set('Authorization', alice);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({ tickets: 1, canCancel: true, event: { name: 'Rock Night' } });
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).get('/api/bookings/me');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    let booking;

    beforeEach(async () => {
      ({ body: booking } = await book(alice, 3));
    });

    const cancel = (auth, id = booking.id) =>
      request(ctx.app).post(`/api/bookings/${id}/cancel`).set('Authorization', auth);

    it('cancels the booking and returns the tickets', async () => {
      const res = await cancel(alice);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
      expect(await seatsLeft()).toBe(5);
    });

    it("returns 403 when cancelling someone else's booking", async () => {
      const res = await cancel(bob);

      expect(res.status).toBe(403);
      expect(await seatsLeft()).toBe(2);
    });

    it('returns 409 when cancelling twice', async () => {
      await cancel(alice);

      const res = await cancel(alice);

      expect(res.status).toBe(409);
      expect(await seatsLeft()).toBe(5);
    });

    it('returns 404 for an unknown booking', async () => {
      const res = await cancel(alice, 'missing');

      expect(res.status).toBe(404);
    });
  });
});
