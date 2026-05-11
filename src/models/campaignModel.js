const pool = require('../config/db')

// Get all campaigns
const getAllCampaigns = async () => {
  const result = await pool.query(
    'SELECT * FROM campaigns ORDER BY created_at DESC'
  )
  return result.rows
}

// Get campaign by id
const getCampaignById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM campaigns WHERE id = $1',
    [id]
  )
  return result.rows[0]
}

// Get active campaigns
const getActiveCampaigns = async () => {
  const result = await pool.query(
    'SELECT * FROM campaigns WHERE is_active = true ORDER BY created_at DESC'
  )
  return result.rows
}

// Create campaign
const createCampaign = async (title, description, goal_amount, start_date, end_date) => {
  const result = await pool.query(
    'INSERT INTO campaigns (title, description, goal_amount, start_date, end_date) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [title, description, goal_amount, start_date, end_date]
  )
  return result.rows[0]
}

// Update campaign
const updateCampaign = async (id, title, description, goal_amount, start_date, end_date, is_active) => {
  const result = await pool.query(
    'UPDATE campaigns SET title=$1, description=$2, goal_amount=$3, start_date=$4, end_date=$5, is_active=$6 WHERE id=$7 RETURNING *',
    [title, description, goal_amount, start_date, end_date, is_active, id]
  )
  return result.rows[0]
}

// Update raised amount
const updateRaisedAmount = async (id, amount) => {
  const result = await pool.query(
    'UPDATE campaigns SET raised_amount = raised_amount + $1 WHERE id = $2 RETURNING *',
    [amount, id]
  )
  return result.rows[0]
}

// Delete campaign
const deleteCampaign = async (id) => {
  await pool.query('DELETE FROM campaigns WHERE id = $1', [id])
}

module.exports = { getAllCampaigns, getCampaignById, getActiveCampaigns, createCampaign, updateCampaign, updateRaisedAmount, deleteCampaign }