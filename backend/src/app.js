const express = require('express');
const cors = require('cors');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { authenticate } = require('./middleware/auth');
const { authRoutes } = require('./routes/authRoutes');
const { eventRoutes } = require('./routes/eventRoutes');
const { eventBookingRoutes, bookingRoutes } = require('./routes/bookingRoutes');

/**
 * Builds the Express application.
 *
 * All collaborators are injected so the same app can run against MongoDB in
 * production and in-memory repositories in tests.
 *
 * @param {object} deps
 * @param {import('./services/authService').AuthService} deps.authService
 * @param {import('./services/eventService').EventService} deps.eventService
 * @param {import('./services/bookingService').BookingService} deps.bookingService
 * @param {import('./services/tokenService').TokenService} deps.tokenService
 * @param {string} [deps.corsOrigin] allowed browser origin (defaults to any)
 */
function createApp(deps = {}) {
  const app = express();

  app.use(cors({ origin: deps.corsOrigin || '*' }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  if (deps.authService && deps.tokenService && deps.eventService && deps.bookingService) {
    const signedIn = authenticate(deps.tokenService);

    app.use('/api/auth', authRoutes(deps));
    app.use('/api/events', signedIn, eventRoutes(deps), eventBookingRoutes(deps));
    app.use('/api/bookings', signedIn, bookingRoutes(deps));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
