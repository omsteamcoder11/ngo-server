const {
  getAllDonations,
  getDonationsByDonor,
  createDonation,
  getDonationById,
  deleteDonationById,
} = require('../models/donationModel')

const getDonations = async (request, reply) => {
  try {
    const filters = {
      search:         request.query.search         || '',
      status:         request.query.status         || 'all',
      method:         request.query.method         || 'all',
      category:       request.query.category       || 'all',
      donation_type:  request.query.donation_type  || 'all',
      donate_towards: request.query.donate_towards || 'all',
      date_from:      request.query.date_from      || '',
      date_to:        request.query.date_to        || '',
      page:           request.query.page           || 1,
      limit:          request.query.limit          || 20,
    }
    const data = await getAllDonations(filters)
    return reply.send({ success: true, ...data })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error fetching donations', error: err.message })
  }
}

const getDonorDonations = async (request, reply) => {
  try {
    const donations = await getDonationsByDonor(request.params.donor_id)
    return reply.send({ success: true, donations })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error fetching donations', error: err.message })
  }
}

const addDonation = async (request, reply) => {
  const { donor_id, amount, payment_method, campaign_id, notes } = request.body
  try {
    const donation = await createDonation(donor_id, amount, payment_method, campaign_id, notes)
    return reply.code(201).send({ success: true, message: 'Donation recorded successfully', donation })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error recording donation', error: err.message })
  }
}

const getDonation = async (request, reply) => {
  try {
    const donation = await getDonationById(request.params.id)
    if (!donation) return reply.code(404).send({ success: false, message: 'Donation not found' })
    return reply.send({ success: true, donation })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error fetching donation', error: err.message })
  }
}

const deleteDonation = async (request, reply) => {
  try {
    const deleted = await deleteDonationById(request.params.id)
    if (!deleted) return reply.code(404).send({ success: false, message: 'Donation not found' })
    return reply.send({ success: true, message: 'Donation deleted successfully' })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error deleting donation', error: err.message })
  }
}

module.exports = { getDonations, getDonorDonations, addDonation, getDonation, deleteDonation }