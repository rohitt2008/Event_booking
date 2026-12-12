const { createApp } = require('./app');
const { AuthService } = require('./services/authService');
const { TokenService } = require('./services/tokenService');
const { PasswordHasher } = require('./services/passwordHasher');

/**
 * Composition root: the one place that decides which concrete classes are
 * used. Production passes Mongo repositories; tests pass in-memory ones.
 */
function buildContainer({ userRepository, jwtSecret, jwtExpiresIn = '1d', bcryptRounds = 10 }) {
  const tokenService = new TokenService({ secret: jwtSecret, expiresIn: jwtExpiresIn });
  const authService = new AuthService({
    userRepository,
    passwordHasher: new PasswordHasher({ rounds: bcryptRounds }),
    tokenService,
  });

  const app = createApp({ authService, tokenService });
  return { app, authService, tokenService };
}

module.exports = { buildContainer };
