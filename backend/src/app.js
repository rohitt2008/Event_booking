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
 * All collaborators (services, token handling) are injected so the same app
 * can run against MongoDB in production and in-memory repositories in tests.
 */
function createApp(dependencies = {}) {
  const app = express();

  app.use(cors({ origin: dependencies.corsOrigin || '*' }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  if (dependencies.authService) {
    app.use('/api/auth', authRoutes(dependencies));
  }

  if (dependencies.tokenService) {
    const signedIn = authenticate(dependencies.tokenService);
    if (dependencies.bookingService) {
      app.use('/api/events', signedIn, eventBookingRoutes(dependencies));
      app.use('/api/bookings', signedIn, bookingRoutes(dependencies));
    }
    if (dependencies.eventService) app.use('/api/events', signedIn, eventRoutes(dependencies));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
