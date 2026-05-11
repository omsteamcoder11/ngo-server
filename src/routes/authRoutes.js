const { register, login } = require('../controllers/authController')

async function authRoutes(fastify, options) {
  fastify.post('/api/auth/register', register)
  fastify.post('/api/auth/login', login)
}

module.exports = authRoutes