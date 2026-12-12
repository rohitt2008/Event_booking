const { InMemoryUserRepository } = require('../../src/repositories/memory/userRepository');
const { InMemoryEventRepository } = require('../../src/repositories/memory/eventRepository');
const { InMemoryBookingRepository } = require('../../src/repositories/memory/bookingRepository');
const {
  userRepositoryContract,
  eventRepositoryContract,
  bookingRepositoryContract,
} = require('../contracts/repositoryContracts');

describe('In-memory repositories', () => {
  userRepositoryContract(() => new InMemoryUserRepository());
  eventRepositoryContract(() => new InMemoryEventRepository());
  bookingRepositoryContract(() => new InMemoryBookingRepository());
});
