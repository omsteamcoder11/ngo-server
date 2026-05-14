const {
  getAllDonors,
  getDonorById,
  createDonor,
  updateDonor,
  deleteDonor,
  upsertDonorByEmail
} = require('../models/donorModel')

// Get all donors
const getDonors = async (request, reply) => {
  try {
    const donors = await getAllDonors()
    return reply.send({ donors })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching donors', error: err.message })
  }
}

// Get single donor
const getDonor = async (request, reply) => {
  try {
    const donor = await getDonorById(request.params.id)
    if (!donor) return reply.code(404).send({ message: 'Donor not found' })
    return reply.send({ donor })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching donor', error: err.message })
  }
}

// Create donor
const addDonor = async (request, reply) => {
  try {
    const donor = await createDonor(request.body)
    return reply.code(201).send({ message: 'Donor created successfully', donor })
  } catch (err) {
    return reply.code(500).send({ message: 'Error creating donor', error: err.message })
  }
}

// Update donor — fixed: now includes donor_category
const editDonor = async (request, reply) => {
  const { name, email, phone, address_line1, donor_type, donor_category } = request.body
  try {
    const donor = await updateDonor(
      request.params.id,
      name, email, phone, address_line1, donor_type, donor_category
    )
    if (!donor) return reply.code(404).send({ message: 'Donor not found' })
    return reply.send({ message: 'Donor updated successfully', donor })
  } catch (err) {
    return reply.code(500).send({ message: 'Error updating donor', error: err.message })
  }
}

// Delete donor
const removeDonor = async (request, reply) => {
  try {
    await deleteDonor(request.params.id)
    return reply.send({ message: 'Donor deleted successfully' })
  } catch (err) {
    return reply.code(500).send({ message: 'Error deleting donor', error: err.message })
  }
}

// Upsert donor by email
const upsertDonor = async (request, reply) => {
  try {
    const donor = await upsertDonorByEmail(request.body)
    return reply.send({ message: 'Donor saved successfully', donor })
  } catch (err) {
    return reply.code(500).send({ message: 'Error saving donor', error: err.message })
  }
}

module.exports = { getDonors, getDonor, addDonor, editDonor, removeDonor, upsertDonor }