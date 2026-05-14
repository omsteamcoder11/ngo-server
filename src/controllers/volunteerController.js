const { createVolunteer, getVolunteers } = require('../models/volunteerModel')

const submitVolunteer = async (request, reply) => {
  const { first_name, last_name, email, phone, state, city, interests } = request.body
  if (!first_name || !last_name || !email || !phone || !state || !city || !interests) {
    return reply.status(400).send({ error: 'All fields are required.' })
  }
  const volunteer = await createVolunteer({ first_name, last_name, email, phone, state, city, interests })
  return reply.status(201).send({ success: true, id: volunteer.id })
}

const listVolunteers = async (request, reply) => {
  const { search = '', page = 1, limit = 20 } = request.query
  const { rows, total } = await getVolunteers({ search, page: parseInt(page), limit: parseInt(limit) })
  return reply.send({
    volunteers: rows,
    pagination: { total, page: parseInt(page), limit: parseInt(limit) }
  })
}

module.exports = { submitVolunteer, listVolunteers }