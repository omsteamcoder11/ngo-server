const fastify = require('fastify')({ logger: true })
require('dotenv').config()
const path = require('path')
const pool = require('./config/db')
const redis = require('./config/redis')

// plugins
fastify.register(require('@fastify/cors'), {
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://192.168.86.2:3000',  // ✅ Add this line
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
})
fastify.register(require('@fastify/helmet'), {
  crossOriginResourcePolicy: { policy: 'cross-origin' }
})
fastify.register(require('@fastify/jwt'), {
  secret: process.env.JWT_SECRET,
  sign: { expiresIn: '7d' }
})
fastify.register(require('@fastify/multipart'), {
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
})
fastify.register(require('@fastify/static'), {
  root: path.join(__dirname, '../uploads'),
  prefix: '/uploads/'
})

// routes
fastify.register(require('./routes/authRoutes'))
fastify.register(require('./routes/donorRoutes'))
fastify.register(require('./routes/donationRoutes'))
fastify.register(require('./routes/sponsorRoutes'))
fastify.register(require('./routes/childRoutes'))
fastify.register(require('./routes/programRoutes'))
fastify.register(require('./routes/campaignRoutes'))
fastify.register(require('./routes/reportRoutes'))
fastify.register(require('./routes/paymentRoutes'))

fastify.get('/', async (request, reply) => {
  return { message: 'NGO Server is running!' }
})

const start = async () => {
  try {
    await fastify.listen({ port: 5000, host: '0.0.0.0' })
    console.log('Server running on port 5000')
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()