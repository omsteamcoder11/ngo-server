const {
  getSponsors, getSponsor, addSponsor, editSponsor, removeSponsor,
  createOrder, createSubscription,
  verifyPayment, verifySubscription,
  getReceipt,
} = require('../controllers/sponsorController')
const authenticate = require('../middleware/authenticate')

async function sponsorRoutes(fastify, options) {

  // ─── Payment Routes (public — called from frontend) ──────────────────────
  fastify.post('/api/payment/create-order',        createOrder)
  fastify.post('/api/payment/create-subscription', createSubscription)
  fastify.post('/api/payment/verify',              verifyPayment)
  fastify.post('/api/payment/verify-subscription', verifySubscription)

  // ─── Receipt (public — donor downloads their own receipt) ────────────────
  fastify.get('/api/sponsors/:id/receipt', getReceipt)

  // ─── Sponsor CRUD (protected) ─────────────────────────────────────────────
  fastify.get('/api/sponsors',     { preHandler: [authenticate] }, getSponsors)
  fastify.get('/api/sponsors/:id', { preHandler: [authenticate] }, getSponsor)
  fastify.post('/api/sponsors',    { preHandler: [authenticate] }, addSponsor)
  fastify.put('/api/sponsors/:id', { preHandler: [authenticate] }, editSponsor)
  fastify.delete('/api/sponsors/:id', { preHandler: [authenticate] }, removeSponsor)
}

module.exports = sponsorRoutes