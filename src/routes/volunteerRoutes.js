const { submitVolunteer, listVolunteers } = require('../controllers/volunteerController')
const authenticate = require('../middleware/authenticate')

async function volunteerRoutes(fastify, options) {
  fastify.post('/api/volunteers', submitVolunteer)
  fastify.get('/api/volunteers', { preHandler: [authenticate] }, listVolunteers)
}

module.exports = volunteerRoutes