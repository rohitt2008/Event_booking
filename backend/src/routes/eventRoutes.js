const { Router } = require('express');
const { requireAdmin } = require('../middleware/auth');

/**
 * /api/events — every route needs a signed-in user (applied by the app);
 * changes to the catalogue additionally need the admin role.
 */
function eventRoutes({ eventService }) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await eventService.listUpcoming());
  });

  // Declared before '/:id' so "search" is not treated as an id.
  router.get('/search', async (req, res) => {
    res.json(await eventService.search(req.query));
  });

  router.get('/:id', async (req, res) => {
    res.json(await eventService.getById(req.params.id));
  });

  router.post('/', requireAdmin, async (req, res) => {
    res.status(201).json(await eventService.create(req.body));
  });

  router.put('/:id', requireAdmin, async (req, res) => {
    res.json(await eventService.update(req.params.id, req.body));
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    await eventService.delete(req.params.id);
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, async (req, res) => {
    res.json(await eventService.addSeats(req.params.id, req.body?.seats));
  });

  return router;
}

module.exports = { eventRoutes };
