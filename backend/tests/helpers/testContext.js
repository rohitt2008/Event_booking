const { buildContainer } = require('../../src/container');
const { InMemoryUserRepository } = require('../../src/repositories/memory/userRepository');

/**
 * Wires the real app with in-memory repositories and a cheap bcrypt cost,
 * so API tests exercise every layer except the database driver.
 */
function createTestContext() {
  const repositories = {
    userRepository: new InMemoryUserRepository(),
  };
  const container = buildContainer({
    ...repositories,
    jwtSecret: 'test-secret',
    bcryptRounds: 4,
  });
  return { ...container, ...repositories };
}

module.exports = { createTestContext };
