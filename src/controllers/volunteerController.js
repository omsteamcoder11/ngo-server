const { volunteerModel } = require('../models/volunteerModel');

const ALLOWED_STATUSES = ["pending", "approved", "rejected", "contacted"];

const volunteerController = {

  async register(req, reply) {
    try {
      const body = req.body;
      if (!body.name?.trim())             return reply.status(400).send({ message: "Name is required" });
      if (!body.email?.trim())            return reply.status(400).send({ message: "Email is required" });
      if (!body.phone?.trim())            return reply.status(400).send({ message: "Phone is required" });
      if (!body.age)                      return reply.status(400).send({ message: "Age is required" });
      if (!body.gender?.trim())           return reply.status(400).send({ message: "Gender is required" });
      if (!body.city?.trim())             return reply.status(400).send({ message: "City is required" });
      if (!body.area_of_interest?.trim()) return reply.status(400).send({ message: "Area of interest is required" });
      if (!body.availability?.trim())     return reply.status(400).send({ message: "Availability is required" });

      const volunteer = await volunteerModel.create(body);
      return reply.status(201).send({ message: "Volunteer registered successfully", volunteer });
    } catch (err) {
      req.log.error(err);
      return reply.status(500).send({ message: "Internal server error" });
    }
  },

  async getAll(req, reply) {
    try {
      const { area } = req.query;
      const volunteers = area
        ? await volunteerModel.getByAreaOfInterest(area)
        : await volunteerModel.getAll();
      return reply.send({ volunteers });
    } catch (err) {
      req.log.error(err);
      return reply.status(500).send({ message: "Internal server error" });
    }
  },

  async getById(req, reply) {
    try {
      const { id } = req.params;
      const volunteer = await volunteerModel.getById(Number(id));
      if (!volunteer) return reply.status(404).send({ message: "Volunteer not found" });
      return reply.send({ volunteer });
    } catch (err) {
      req.log.error(err);
      return reply.status(500).send({ message: "Internal server error" });
    }
  },

  async updateStatus(req, reply) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!ALLOWED_STATUSES.includes(status))
        return reply.status(400).send({ message: "Invalid status" });

      const volunteer = await volunteerModel.updateStatus(Number(id), status);
      if (!volunteer) return reply.status(404).send({ message: "Volunteer not found" });
      return reply.send({ message: "Status updated", volunteer });
    } catch (err) {
      req.log.error(err);
      return reply.status(500).send({ message: "Internal server error" });
    }
  },
};

module.exports = { volunteerController };