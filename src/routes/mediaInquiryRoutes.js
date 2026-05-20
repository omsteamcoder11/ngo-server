const {
  submitMediaInquiry,
  fetchAllMediaInquiries,
  fetchMediaInquiryById,
  updateStatus,
  removeMediaInquiry,
} = require('../controllers/mediaInquiryController')

const authenticate = require('../middleware/authenticate')

async function mediaInquiryRoutes(fastify, options) {
  fastify.post('/api/media-inquiries', submitMediaInquiry)
  fastify.get('/api/media-inquiries', { preHandler: [authenticate] }, fetchAllMediaInquiries)
  fastify.get('/api/media-inquiries/:id', { preHandler: [authenticate] }, fetchMediaInquiryById)
  fastify.patch('/api/media-inquiries/:id/status', { preHandler: [authenticate] }, updateStatus)
  fastify.delete('/api/media-inquiries/:id', { preHandler: [authenticate] }, removeMediaInquiry)
}

module.exports = mediaInquiryRoutes