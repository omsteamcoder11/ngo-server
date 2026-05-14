const { getDashboardStats } = require('../controllers/dashboardController')
const authenticate = require('../middleware/authenticate')

async function dashboardRoutes(fastify, options) {
  fastify.get('/api/dashboard', { preHandler: [authenticate] }, getDashboardStats)
}

module.exports = dashboardRoutes