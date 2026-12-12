const bcrypt = require('bcryptjs');

/** Thin wrapper around bcrypt so the hashing cost is configurable (cheap in tests). */
class PasswordHasher {
  constructor({ rounds = 10 } = {}) {
    this.rounds = rounds;
  }

  hash(plainText) {
    return bcrypt.hash(plainText, this.rounds);
  }

  matches(plainText, hash) {
    return bcrypt.compare(plainText, hash);
  }
}

module.exports = { PasswordHasher };
