const {
  getChildren, getChild, getAvailableChildren,
  getChildSponsorsList, addChild, editChild,
  uploadChildImage, linkSponsor, removeChild
} = require('../controllers/childController')
const authenticate = require('../middleware/authenticate')

async function childRoutes(fastify, options) {
  // Public routes
  fastify.get('/api/children', getChildren)
  fastify.get('/api/children/available', getAvailableChildren)
  fastify.get('/api/children/:id', getChild)

  // Protected routes
  fastify.post('/api/children', { preHandler: [authenticate] }, addChild)
  fastify.put('/api/children/:id', { preHandler: [authenticate] }, editChild)
  fastify.post('/api/children/:id/upload-image', { preHandler: [authenticate] }, uploadChildImage)
  fastify.get('/api/children/:id/sponsors', { preHandler: [authenticate] }, getChildSponsorsList)
  fastify.put('/api/children/:id/sponsor', { preHandler: [authenticate] }, linkSponsor)
  fastify.delete('/api/children/:id', { preHandler: [authenticate] }, removeChild)
}

module.exports = childRoutes