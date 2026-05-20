const {
  getDonations,
  getDonorDonations,
  addDonation,
  getDonation,
  deleteDonation
} = require('../controllers/donationController')
const authenticate = require('../middleware/authenticate')

async function donationRoutes(fastify, options) {
  fastify.get('/api/donations',                    { preHandler: [authenticate] }, getDonations)
  fastify.get('/api/donations/:id',                { preHandler: [authenticate] }, getDonation)
  fastify.get('/api/donations/donor/:donor_id',    { preHandler: [authenticate] }, getDonorDonations)
  fastify.post('/api/donations',                                                   addDonation)
  fastify.delete('/api/donations/:id',             { preHandler: [authenticate] }, deleteDonation)
}

module.exports = donationRoutes