const jwt = require('jsonwebtoken');
const { UnauthorizedError } = require('../errors');

/** Issues and verifies the JWTs that protect the API. */
class TokenService {
  constructor({ secret, expiresIn = '1d' }) {
    if (!secret) throw new Error('TokenService needs a secret');
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  /** @param {{id: string, role: string, name: string}} user */
  sign(user) {
    return jwt.sign({ sub: user.id, role: user.role, name: user.name }, this.secret, {
      expiresIn: this.expiresIn,
    });
  }

  /** @returns {{sub: string, role: string, name: string}} the token's claims */
  verify(token) {
    try {
      return jwt.verify(token, this.secret);
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}

module.exports = { TokenService };
