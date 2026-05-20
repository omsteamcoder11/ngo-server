const { createVolunteer, getVolunteers, deleteVolunteer } = require('../models/volunteerModel')

const submitVolunteer = async (request, reply) => {
  const {
    first_name, last_name, email, phone, state, city, interests,
    dob, gender, area_of_interest, availability, occupation, prior_experience
  } = request.body

  if (!first_name || !last_name || !email || !phone || !state || !city || !interests) {
    return reply.status(400).send({ error: 'All required fields must be filled.' })
  }

  try {
    const volunteer = await createVolunteer({
      first_name, last_name, email, phone, state, city, interests,
      dob, gender, area_of_interest, availability, occupation, prior_experience
    })
    return reply.status(201).send({ success: true, id: volunteer.id })
  } catch (err) {
    request.log.error(err)
    return reply.status(500).send({ error: 'Failed to submit volunteer application.' })
  }
}

const listVolunteers = async (request, reply) => {
  const { search = '', page = 1, limit = 20 } = request.query
  try {
    const { rows, total } = await getVolunteers({
      search,
      page: parseInt(page),
      limit: parseInt(limit)
    })
    return reply.send({
      volunteers: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) }
    })
  } catch (err) {
    request.log.error(err)
    return reply.status(500).send({ error: 'Failed to fetch volunteers.' })
  }
}

const removeVolunteer = async (request, reply) => {
  try {
    await deleteVolunteer(request.params.id)
    return reply.send({ message: 'Volunteer deleted successfully' })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ message: 'Error deleting volunteer', error: err.message })
  }
}

module.exports = { submitVolunteer, listVolunteers, removeVolunteer }