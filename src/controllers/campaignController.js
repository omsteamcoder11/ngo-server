const {
  getAllCampaigns,
  getCampaignById,
  getActiveCampaigns,
  createCampaign,
  updateCampaign,
  updateRaisedAmount,
  deleteCampaign
} = require('../models/campaignModel')

// Get all campaigns
const getCampaigns = async (request, reply) => {
  try {
    const campaigns = await getAllCampaigns()
    return reply.send({ campaigns })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching campaigns', error: err.message })
  }
}

// Get single campaign
const getCampaign = async (request, reply) => {
  try {
    const campaign = await getCampaignById(request.params.id)
    if (!campaign) return reply.code(404).send({ message: 'Campaign not found' })
    return reply.send({ campaign })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching campaign', error: err.message })
  }
}

// Get active campaigns
const getActive = async (request, reply) => {
  try {
    const campaigns = await getActiveCampaigns()
    return reply.send({ campaigns })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching campaigns', error: err.message })
  }
}

// Create campaign
const addCampaign = async (request, reply) => {
  const { title, description, goal_amount, start_date, end_date } = request.body
  try {
    const campaign = await createCampaign(title, description, goal_amount, start_date, end_date)
    return reply.code(201).send({ message: 'Campaign created successfully', campaign })
  } catch (err) {
    return reply.code(500).send({ message: 'Error creating campaign', error: err.message })
  }
}

// Update campaign
const editCampaign = async (request, reply) => {
  const { title, description, goal_amount, start_date, end_date, is_active } = request.body
  try {
    const campaign = await updateCampaign(request.params.id, title, description, goal_amount, start_date, end_date, is_active)
    if (!campaign) return reply.code(404).send({ message: 'Campaign not found' })
    return reply.send({ message: 'Campaign updated successfully', campaign })
  } catch (err) {
    return reply.code(500).send({ message: 'Error updating campaign', error: err.message })
  }
}

// Delete campaign
const removeCampaign = async (request, reply) => {
  try {
    await deleteCampaign(request.params.id)
    return reply.send({ message: 'Campaign deleted successfully' })
  } catch (err) {
    return reply.code(500).send({ message: 'Error deleting campaign', error: err.message })
  }
}

module.exports = { getCampaigns, getCampaign, getActive, addCampaign, editCampaign, removeCampaign }