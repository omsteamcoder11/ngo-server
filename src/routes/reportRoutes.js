const { getDashboardStats, getImpactStats } = require('../controllers/reportController')
const authenticate = require('../middleware/authenticate')

async function reportRoutes(fastify, options) {
  fastify.get('/api/reports/dashboard', { preHandler: [authenticate] }, getDashboardStats)
  fastify.get('/api/reports/impact', getImpactStats)
}

module.exports = reportRoutes