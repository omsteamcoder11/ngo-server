const {
  getCampaigns,
  getCampaign,
  getActive,
  addCampaign,
  editCampaign,
  removeCampaign
} = require('../controllers/campaignController')
const authenticate = require('../middleware/authenticate')

async function campaignRoutes(fastify, options) {
  fastify.get('/api/campaigns', getCampaigns)
  fastify.get('/api/campaigns/active', getActive)
  fastify.get('/api/campaigns/:id', getCampaign)
  fastify.post('/api/campaigns', { preHandler: [authenticate] }, addCampaign)
  fastify.put('/api/campaigns/:id', { preHandler: [authenticate] }, editCampaign)
  fastify.delete('/api/campaigns/:id', { preHandler: [authenticate] }, removeCampaign)
}

module.exports = campaignRoutes