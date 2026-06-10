const fastify = require('fastify')({ logger: true })
require('dotenv').config()
const path = require('path')
const pool = require('./config/db')
const redis = require('./config/redis')

// plugins
fastify.register(require('@fastify/cors'), {
  origin: true,        // ✅ allows all origins properly
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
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
  limits: { fileSize: 5 * 1024 * 1024 }
})
fastify.addContentTypeParser('application/json', { parseAs: 'string' }, function (req, body, done) {
  try {
    done(null, JSON.parse(body))
  } catch (err) {
    err.statusCode = 400
    done(err, undefined)
  }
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
fastify.register(require('./routes/volunteerRoutes'))
fastify.register(require('./routes/dashboardRoutes'))
fastify.register(require('./routes/mediaInquiryRoutes'))
fastify.register(require('./routes/galleryRoutes'))
fastify.register(require('./routes/eventRoutes'))
fastify.register(require('./routes/registrationRoutes'))
fastify.register(require('./routes/supportRequestRoutes')) 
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