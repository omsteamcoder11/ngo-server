const {
  addRegistration,
  getRegistrations,
  getEventRegistrations,
  updateStatus,
  removeRegistration
} = require('../controllers/registrationController')
const authenticate = require('../middleware/authenticate')

async function registrationRoutes(fastify, options) {
  // ── Public Routes ──
  fastify.post('/api/registrations', addRegistration)

  // ── Admin Protected Routes ──
  fastify.get('/api/registrations', { preHandler: [authenticate] }, getRegistrations)
  fastify.get('/api/registrations/event/:event_id', { preHandler: [authenticate] }, getEventRegistrations)
  fastify.put('/api/registrations/:id/status', { preHandler: [authenticate] }, updateStatus)
  fastify.delete('/api/registrations/:id', { preHandler: [authenticate] }, removeRegistration)
}

module.exports = registrationRoutes