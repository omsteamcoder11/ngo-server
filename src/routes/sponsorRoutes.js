const {
  createSponsorOrder,
  verifySponsorPayment,
  getSponsors,
  getSponsor,
  deleteSponsor
} = require('../controllers/sponsorController')
const authenticate = require('../middleware/authenticate')

async function sponsorRoutes(fastify, options) {

  // ─── Payment Routes (public) ─────────────────────────────────────────────
  fastify.post('/api/sponsors/create-order', createSponsorOrder)
  fastify.post('/api/sponsors/verify',       verifySponsorPayment)

  // ─── Sponsor CRUD (protected) ─────────────────────────────────────────────
  fastify.get('/api/sponsors',        { preHandler: [authenticate] }, getSponsors)
  fastify.get('/api/sponsors/:id',    { preHandler: [authenticate] }, getSponsor)
  fastify.delete('/api/sponsors/:id', { preHandler: [authenticate] }, deleteSponsor)
}

module.exports = sponsorRoutes