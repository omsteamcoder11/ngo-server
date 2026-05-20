const { submitVolunteer, listVolunteers, removeVolunteer } = require('../controllers/volunteerController')
const authenticate = require('../middleware/authenticate')

async function volunteerRoutes(fastify, options) {
  fastify.post('/api/volunteers', submitVolunteer)
  fastify.get('/api/volunteers', { preHandler: [authenticate] }, listVolunteers)
  fastify.delete('/api/volunteers/:id', { preHandler: [authenticate] }, removeVolunteer)

}

module.exports = volunteerRoutes