const { createOrder, verifyPayment } = require('../controllers/paymentController')

async function paymentRoutes(fastify, options) {
  fastify.post('/api/donations/create-order', createOrder)
  fastify.post('/api/payments/verify', verifyPayment)
}

module.exports = paymentRoutes