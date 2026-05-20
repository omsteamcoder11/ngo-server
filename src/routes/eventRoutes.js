const {
  getEvents,
  getEvent,
  addEvent,
  editEvent,
  removeEvent,
  getAllEventsAdmin  // ← add this
} = require('../controllers/eventController')
const authenticate = require('../middleware/authenticate')

async function eventRoutes(fastify, options) {
  // ── Public Routes ──
  fastify.get('/api/events', getEvents)
  fastify.get('/api/events/:id', getEvent)

  // ── Admin: See ALL events including hidden ──  ← add this
  fastify.get('/api/events/all', { preHandler: [authenticate] }, getAllEventsAdmin)

  // ── Protected Routes (Admin only) ──
  fastify.post('/api/events', { preHandler: [authenticate] }, addEvent)
  fastify.put('/api/events/:id', { preHandler: [authenticate] }, editEvent)
  fastify.delete('/api/events/:id', { preHandler: [authenticate] }, removeEvent)
}

module.exports = eventRoutes