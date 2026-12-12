const { createApp } = require('./app');
const { AuthService } = require('./services/authService');
const { EventService } = require('./services/eventService');
const { BookingService } = require('./services/bookingService');
const { TokenService } = require('./services/tokenService');
const { PasswordHasher } = require('./services/passwordHasher');

const systemClock = { now: () => new Date() };

/**
 * Composition root: the one place that decides which concrete classes are
 * used. Production passes Mongo repositories; tests pass in-memory ones.
 */
function buildContainer({
  userRepository,
  eventRepository,
  bookingRepository,
  clock = systemClock,
  jwtSecret,
  jwtExpiresIn = '1d',
  bcryptRounds = 10,
  corsOrigin,
}) {
  const tokenService = new TokenService({ secret: jwtSecret, expiresIn: jwtExpiresIn });
  const authService = new AuthService({
    userRepository,
    passwordHasher: new PasswordHasher({ rounds: bcryptRounds }),
    tokenService,
  });
  const eventService = new EventService({ eventRepository, clock });
  const bookingService = new BookingService({ bookingRepository, eventRepository, clock });

  const app = createApp({ authService, eventService, bookingService, tokenService, corsOrigin });
  return { app, authService, eventService, bookingService, tokenService };
}

module.exports = { buildContainer };
