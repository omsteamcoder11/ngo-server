const { volunteerController } = require('../controllers/volunteerController');

async function volunteerRoutes(fastify) {
  fastify.post("/api/volunteers/register",    volunteerController.register);
  fastify.get("/api/volunteers",              volunteerController.getAll);
  fastify.get("/api/volunteers/:id",          volunteerController.getById);
  fastify.patch("/api/volunteers/:id/status", volunteerController.updateStatus);
}

module.exports = volunteerRoutes;