const request = require('supertest');
const { createTestContext } = require('../helpers/testContext');
const { eventInput, daysFromNow } = require('../helpers/fixtures');

describe('Events API', () => {
  let ctx;
  let admin;
  let user;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = (await ctx.signIn('admin')).auth;
    user = (await ctx.signIn('user')).auth;
  });

  const createEvent = (overrides) =>
    request(ctx.app).post('/api/events').set('Authorization', admin).send(eventInput(overrides));

  describe('authentication', () => {
    it('returns 401 without a token', async () => {
      const res = await request(ctx.app).get('/api/events');

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/authentication required/i);
    });

    it('returns 401 for an invalid token', async () => {
      const res = await request(ctx.app).get('/api/events').set('Authorization', 'Bearer nonsense');

      expect(res.status).toBe(401);
    });

    it('returns 401 for a non-bearer authorization header', async () => {
      const res = await request(ctx.app).get('/api/events').set('Authorization', 'Basic abc');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const res = await createEvent();

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: expect.any(String), code: 'ROCK-2027', seatsAvailable: 100 });
    });

    it('forbids regular users', async () => {
      const res = await request(ctx.app).post('/api/events').set('Authorization', user).send(eventInput());

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/admin/i);
    });

    it('returns 409 for a duplicate event code', async () => {
      await createEvent();

      const res = await createEvent({ name: 'Another' });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('An event with code ROCK-2027 already exists');
    });

    it('returns 400 for invalid data', async () => {
      const res = await createEvent({ price: -1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/price/i);
    });
  });

  describe('GET /api/events', () => {
    it('lists upcoming events for any signed-in user', async () => {
      await createEvent({ code: 'B', dateTime: daysFromNow(9).toISOString() });
      await createEvent({ code: 'A', dateTime: daysFromNow(3).toISOString() });

      const res = await request(ctx.app).get('/api/events').set('Authorization', user);

      expect(res.status).toBe(200);
      expect(res.body.map((e) => e.code)).toEqual(['A', 'B']);
    });
  });

  describe('GET /api/events/search', () => {
    it('filters by the query string', async () => {
      await createEvent({ code: 'ROCK', name: 'Rock Night', category: 'concert', price: 500 });
      await createEvent({ code: 'TECH', name: 'Tech Summit', category: 'conference', price: 3000 });

      const res = await request(ctx.app)
        .get('/api/events/search')
        .query({ category: 'conference', minPrice: 1000 })
        .set('Authorization', user);

      expect(res.status).toBe(200);
      expect(res.body.map((e) => e.code)).toEqual(['TECH']);
    });

    it('returns 400 for invalid filters', async () => {
      const res = await request(ctx.app)
        .get('/api/events/search')
        .query({ maxPrice: 'lots' })
        .set('Authorization', user);

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event', async () => {
      const { body: event } = await createEvent();

      const res = await request(ctx.app).get(`/api/events/${event.id}`).set('Authorization', user);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe('ROCK-2027');
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).get('/api/events/unknown').set('Authorization', user);

      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update an event', async () => {
      const { body: event } = await createEvent();

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin)
        .send({ name: 'Rock Night II', price: 1800 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Rock Night II', price: 1800 });
    });

    it('returns 409 when changing to an existing code', async () => {
      await createEvent({ code: 'TAKEN' });
      const { body: event } = await createEvent({ code: 'MINE' });

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin)
        .send({ code: 'TAKEN' });

      expect(res.status).toBe(409);
    });

    it('forbids regular users', async () => {
      const { body: event } = await createEvent();

      const res = await request(ctx.app).put(`/api/events/${event.id}`).set('Authorization', user).send({ name: 'x' });

      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).put('/api/events/unknown').set('Authorization', admin).send({ name: 'x' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const { body: event } = await createEvent();

      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set('Authorization', admin);

      expect(res.status).toBe(204);
      const after = await request(ctx.app).get(`/api/events/${event.id}`).set('Authorization', admin);
      expect(after.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const { body: event } = await createEvent();

      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set('Authorization', user);

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
      const { body: event } = await createEvent({ seatsAvailable: 10 });

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', admin)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('returns 400 for an invalid seat count', async () => {
      const { body: event } = await createEvent({ seatsAvailable: 10 });

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', admin)
        .send({ seats: 0 });

      expect(res.status).toBe(400);
    });

    it('forbids regular users', async () => {
      const { body: event } = await createEvent();

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', user)
        .send({ seats: 5 });

      expect(res.status).toBe(403);
    });
  });
});
