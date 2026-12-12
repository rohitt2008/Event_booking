const { Router } = require('express');

/** Public endpoints for creating an account and signing in. */
function authRoutes({ authService }) {
  const router = Router();

  router.post('/register', async (req, res) => {
    const session = await authService.register(req.body);
    res.status(201).json(session);
  });

  router.post('/login', async (req, res) => {
    const session = await authService.login(req.body);
    res.json(session);
  });

  return router;
}

module.exports = { authRoutes };
