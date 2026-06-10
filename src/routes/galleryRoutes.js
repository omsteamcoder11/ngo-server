const {
  getGallery,
  getGalleryImage,
  addGalleryImage,
  removeGalleryImage,
  updateGalleryImage
} = require('../controllers/galleryController')
const authenticate = require('../middleware/authenticate')

async function galleryRoutes(fastify, options) {
  // Public routes
  fastify.get('/api/gallery', getGallery)
  fastify.get('/api/gallery/:id', getGalleryImage)

  // Protected routes
  fastify.post('/api/gallery', { preHandler: [authenticate] }, addGalleryImage)
  fastify.delete('/api/gallery/:id', { preHandler: [authenticate] }, removeGalleryImage)
  fastify.put('/api/gallery/:id', { preHandler: [authenticate] }, updateGalleryImage)
}

module.exports = galleryRoutes