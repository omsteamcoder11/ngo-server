const {
  getAllPrograms,
  getProgramById,
  getActivePrograms,
  createProgram,
  updateProgram,
  deleteProgram
} = require('../models/programModel')

// Get all programs
const getPrograms = async (request, reply) => {
  try {
    const programs = await getAllPrograms()
    return reply.send({ programs })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching programs', error: err.message })
  }
}

// Get single program
const getProgram = async (request, reply) => {
  try {
    const program = await getProgramById(request.params.id)
    if (!program) return reply.code(404).send({ message: 'Program not found' })
    return reply.send({ program })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching program', error: err.message })
  }
}

// Get active programs
const getActive = async (request, reply) => {
  try {
    const programs = await getActivePrograms()
    return reply.send({ programs })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching programs', error: err.message })
  }
}

// Create program
const addProgram = async (request, reply) => {
  const { title, description, category, location, start_date, end_date, budget } = request.body
  try {
    const program = await createProgram(title, description, category, location, start_date, end_date, budget)
    return reply.code(201).send({ message: 'Program created successfully', program })
  } catch (err) {
    return reply.code(500).send({ message: 'Error creating program', error: err.message })
  }
}

// Update program
const editProgram = async (request, reply) => {
  const { title, description, category, location, start_date, end_date, budget, is_active } = request.body
  try {
    const program = await updateProgram(request.params.id, title, description, category, location, start_date, end_date, budget, is_active)
    if (!program) return reply.code(404).send({ message: 'Program not found' })
    return reply.send({ message: 'Program updated successfully', program })
  } catch (err) {
    return reply.code(500).send({ message: 'Error updating program', error: err.message })
  }
}

// Delete program
const removeProgram = async (request, reply) => {
  try {
    await deleteProgram(request.params.id)
    return reply.send({ message: 'Program deleted successfully' })
  } catch (err) {
    return reply.code(500).send({ message: 'Error deleting program', error: err.message })
  }
}

module.exports = { getPrograms, getProgram, getActive, addProgram, editProgram, removeProgram }