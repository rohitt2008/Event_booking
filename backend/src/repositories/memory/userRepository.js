const { randomUUID } = require('crypto');

/**
 * In-memory user store used by the fast test suite. It honours the same
 * contract as the Mongo repository: create / findByEmail / findById.
 */
class InMemoryUserRepository {
  constructor() {
    this.users = new Map();
  }

  async create(data) {
    const user = { ...data, id: randomUUID(), createdAt: new Date() };
    this.users.set(user.id, user);
    return { ...user };
  }

  async findByEmail(email) {
    const user = [...this.users.values()].find((u) => u.email === email);
    return user ? { ...user } : null;
  }

  async findById(id) {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }
}

module.exports = { InMemoryUserRepository };
