/**
 * Runs the repository contracts and a full API journey against a real
 * MongoDB (an ephemeral server started by mongodb-memory-server).
 * Run with: npm run test:integration
 */
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MongoUserRepository } = require('../../src/repositories/mongo/userRepository');
const { MongoEventRepository } = require('../../src/repositories/mongo/eventRepository');
const { MongoBookingRepository } = require('../../src/repositories/mongo/bookingRepository');
const { buildContainer } = require('../../src/container');
const { connectDatabase } = require('../../src/db');
const {
  userRepositoryContract,
  eventRepositoryContract,
  bookingRepositoryContract,
} = require('../contracts/repositoryContracts');
const { fixedClock, eventInput } = require('../helpers/fixtures');

jest.setTimeout(60_000);

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri());
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
});

afterEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('Mongo repositories', () => {
  userRepositoryContract(() => new MongoUserRepository());
  eventRepositoryContract(() => new MongoEventRepository());
  bookingRepositoryContract(() => new MongoBookingRepository());

  it('enforces unique event codes at the database level', async () => {
    const events = new MongoEventRepository();
    const data = { ...eventInput(), dateTime: new Date(eventInput().dateTime) };
    await events.create(data);

    await expect(events.create({ ...data, name: 'Duplicate' })).rejects.toMatchObject({ status: 409 });
  });

  it('never oversells under concurrent decrements', async () => {
    const events = new MongoEventRepository();
    const event = await events.create({ ...eventInput({ seatsAvailable: 5 }), dateTime: new Date(eventInput().dateTime) });

    const results = await Promise.all(
      Array.from({ length: 10 }, () => events.decrementSeatsIfAvailable(event.id, 1)),
    );

    expect(results.filter(Boolean)).toHaveLength(5);
    expect((await events.findById(event.id)).seatsAvailable).toBe(0);
  });
});

describe('API against MongoDB', () => {
  it('registers, creates an event, books and cancels end to end', async () => {
    const { app, tokenService } = buildContainer({
      userRepository: new MongoUserRepository(),
      eventRepository: new MongoEventRepository(),
      bookingRepository: new MongoBookingRepository(),
      clock: fixedClock(),
      jwtSecret: 'integration-secret',
      bcryptRounds: 4,
    });
    const adminUser = await new MongoUserRepository().create({
      name: 'Admin', email: 'admin@example.com', passwordHash: 'x', role: 'admin',
    });
    const admin = `Bearer ${tokenService.sign(adminUser)}`;

    const { body: session } = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'secret123' })
      .expect(201);
    const user = `Bearer ${session.token}`;

    const { body: event } = await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(eventInput({ seatsAvailable: 4, price: 250 }))
      .expect(201);

    const { body: booking } = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user)
      .send({ tickets: 3 })
      .expect(201);
    expect(booking.totalPrice).toBe(750);

    const { body: mine } = await request(app).get('/api/bookings/me').set('Authorization', user).expect(200);
    expect(mine).toHaveLength(1);
    expect(mine[0].canCancel).toBe(true);

    await request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', user).expect(200);
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', user).expect(409);

    const { body: after } = await request(app).get(`/api/events/${event.id}`).set('Authorization', user).expect(200);
    expect(after.seatsAvailable).toBe(4);
  });
});
