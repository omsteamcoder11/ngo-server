const {
  createRegistration,
  getAllRegistrations,
  getRegistrationsByEvent,
  updateRegistrationStatus,
  deleteRegistration
} = require('../models/registrationModel')

// ── Create Registration (Public) ──
const addRegistration = async (request, reply) => {
  try {
    const { event_id, event_title, name, email, phone, message } = request.body

    if (!name || !email || !phone || !event_id) {
      return reply.code(400).send({
        success: false,
        message: 'Name, email, phone and event are required'
      })
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return reply.code(400).send({
        success: false,
        message: 'Invalid email address'
      })
    }

    // Basic phone validation
    const phoneRegex = /^[0-9]{10}$/
    if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
      return reply.code(400).send({
        success: false,
        message: 'Invalid phone number — must be 10 digits'
      })
    }

    const registration = await createRegistration({
      event_id,
      event_title,
      name,
      email,
      phone,
      message
    })

    return reply.code(201).send({
      success: true,
      message: 'Registration successful! We will contact you soon.',
      registration
    })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error creating registration',
      error: err.message
    })
  }
}

// ── Get All Registrations (Admin) ──
const getRegistrations = async (request, reply) => {
  try {
    const registrations = await getAllRegistrations()
    return reply.send({ success: true, registrations })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error fetching registrations',
      error: err.message
    })
  }
}

// ── Get Registrations by Event (Admin) ──
const getEventRegistrations = async (request, reply) => {
  try {
    const registrations = await getRegistrationsByEvent(request.params.event_id)
    return reply.send({ success: true, registrations })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error fetching registrations',
      error: err.message
    })
  }
}

// ── Update Status (Admin) ──
const updateStatus = async (request, reply) => {
  try {
    const { status } = request.body
    if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
      return reply.code(400).send({
        success: false,
        message: 'Invalid status — must be pending, confirmed or cancelled'
      })
    }
    const registration = await updateRegistrationStatus(request.params.id, status)
    return reply.send({
      success: true,
      message: 'Status updated successfully',
      registration
    })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error updating status',
      error: err.message
    })
  }
}

// ── Delete Registration (Admin) ──
const removeRegistration = async (request, reply) => {
  try {
    await deleteRegistration(request.params.id)
    return reply.send({
      success: true,
      message: 'Registration deleted successfully'
    })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error deleting registration',
      error: err.message
    })
  }
}

module.exports = {
  addRegistration,
  getRegistrations,
  getEventRegistrations,
  updateStatus,
  removeRegistration
}