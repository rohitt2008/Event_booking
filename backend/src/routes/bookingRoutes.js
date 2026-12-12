const { Router } = require('express');

/** POST /api/events/:id/book — mounted under /api/events. */
function eventBookingRoutes({ bookingService }) {
  const router = Router();

  router.post('/:id/book', async (req, res) => {
    const booking = await bookingService.book(req.user.id, req.params.id, req.body?.tickets);
    res.status(201).json(booking);
  });

  return router;
}

/** /api/bookings — the signed-in user's own bookings. */
function bookingRoutes({ bookingService }) {
  const router = Router();

  router.get('/me', async (req, res) => {
    res.json(await bookingService.listForUser(req.user.id));
  });

  router.post('/:id/cancel', async (req, res) => {
    res.json(await bookingService.cancel(req.user.id, req.params.id));
  });

  return router;
}

module.exports = { eventBookingRoutes, bookingRoutes };
