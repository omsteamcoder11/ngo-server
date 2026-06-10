const {
  getSupportRequests,
  getSupportRequest,
  submitCallbackRequest,
  createDonationOrder,
  verifyDonationPayment,
  updateStatus,
  deleteSupportRequest,
} = require('../controllers/supportRequestController')
const authenticate = require('../middleware/authenticate')

async function supportRequestRoutes(fastify, options) {
  // public
  fastify.post('/api/support/callback',         submitCallbackRequest)
  fastify.post('/api/support/donation/order',   createDonationOrder)
  fastify.post('/api/support/donation/verify',  verifyDonationPayment)

  // admin
  fastify.get('/api/support',                   { preHandler: [authenticate] }, getSupportRequests)
  fastify.get('/api/support/:id',               { preHandler: [authenticate] }, getSupportRequest)
  fastify.patch('/api/support/:id/status',      { preHandler: [authenticate] }, updateStatus)
  fastify.delete('/api/support/:id',            { preHandler: [authenticate] }, deleteSupportRequest)
}

module.exports = supportRequestRoutes