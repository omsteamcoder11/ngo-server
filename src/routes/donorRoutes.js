const {
  getDonors,
  getDonor,
  addDonor,
  editDonor,
  removeDonor,
  upsertDonor
} = require('../controllers/donorController')
const authenticate = require('../middleware/authenticate')

async function donorRoutes(fastify, options) {
  fastify.get('/api/donors', { preHandler: [authenticate] }, getDonors)
  fastify.get('/api/donors/:id', { preHandler: [authenticate] }, getDonor)
  fastify.post('/api/donors', addDonor)
  fastify.post('/api/donors/by-email', upsertDonor)
  fastify.put('/api/donors/:id', { preHandler: [authenticate] }, editDonor)
  fastify.delete('/api/donors/:id', { preHandler: [authenticate] }, removeDonor)
}

module.exports = donorRoutes