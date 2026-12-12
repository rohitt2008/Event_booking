const express = require('express');
const cors = require('cors');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { authRoutes } = require('./routes/authRoutes');

/**
 * Builds the Express application.
 *
 * All collaborators (services, token handling) are injected so the same app
 * can run against MongoDB in production and in-memory repositories in tests.
 */
function createApp(dependencies = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  if (dependencies.authService) {
    app.use('/api/auth', authRoutes(dependencies));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
