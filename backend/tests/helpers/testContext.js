const { buildContainer } = require('../../src/container');
const { InMemoryUserRepository } = require('../../src/repositories/memory/userRepository');
const { InMemoryEventRepository } = require('../../src/repositories/memory/eventRepository');
const { InMemoryBookingRepository } = require('../../src/repositories/memory/bookingRepository');
const { fixedClock } = require('./fixtures');

/**
 * Wires the real app with in-memory repositories, a fixed clock and a cheap
 * bcrypt cost, so API tests exercise every layer except the database driver.
 */
function createTestContext({ clock = fixedClock() } = {}) {
  const repositories = {
    userRepository: new InMemoryUserRepository(),
    eventRepository: new InMemoryEventRepository(),
    bookingRepository: new InMemoryBookingRepository(),
  };
  const container = buildContainer({
    ...repositories,
    clock,
    jwtSecret: 'test-secret',
    bcryptRounds: 4,
  });
  const context = { ...container, ...repositories, clock };

  /** Creates a user directly in the store and returns a bearer header for them. */
  context.signIn = async (role = 'user', email = `${role}-${Math.random()}@example.com`) => {
    const user = await repositories.userRepository.create({ name: `Test ${role}`, email, passwordHash: 'x', role });
    return { user, auth: `Bearer ${container.tokenService.sign(user)}` };
  };

  return context;
}

module.exports = { createTestContext };
