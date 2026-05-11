const {
  getPrograms,
  getProgram,
  getActive,
  addProgram,
  editProgram,
  removeProgram
} = require('../controllers/programController')
const authenticate = require('../middleware/authenticate')

async function programRoutes(fastify, options) {
  fastify.get('/api/programs', getPrograms)
  fastify.get('/api/programs/active', getActive)
  fastify.get('/api/programs/:id', getProgram)
  fastify.post('/api/programs', { preHandler: [authenticate] }, addProgram)
  fastify.put('/api/programs/:id', { preHandler: [authenticate] }, editProgram)
  fastify.delete('/api/programs/:id', { preHandler: [authenticate] }, removeProgram)
}

module.exports = programRoutes