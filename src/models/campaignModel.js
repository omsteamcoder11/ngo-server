const pool = require('../config/db')

const getAllCampaigns = async () => {
  const result = await pool.query('SELECT * FROM campaigns ORDER BY created_at DESC')
  return result.rows
}

const getCampaignById = async (id) => {
  const result = await pool.query('SELECT * FROM campaigns WHERE id = $1', [id])
  return result.rows[0]
}

const getActiveCampaigns = async () => {
  const result = await pool.query(
    'SELECT * FROM campaigns WHERE is_active = true ORDER BY created_at DESC'
  )
  return result.rows
}
const addCampaign = async (request, reply) => {
  try {
    console.log('BODY:', request.body)  // ← add this
    const campaign = await createCampaign(request.body)
    return reply.code(201).send({ message: 'Campaign created successfully', campaign })
  } catch (err) {
    console.error('CREATE ERROR:', err.message)  // ← add this
    return reply.code(500).send({ message: 'Error creating campaign', error: err.message })
  }
}


const createCampaign = async (data) => {
  const {
    title, description, category, location, color,
    goal_amount, raised_amount, donors, status,
    days_left, start_date, end_date
  } = data

  const result = await pool.query(
    `INSERT INTO campaigns 
      (title, description, category, location, color, goal_amount, raised_amount, donors, status, days_left, start_date, end_date, is_active, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,NOW()) RETURNING *`,
    [
      title,
      description || '',
      category || 'General',
      location || 'India',
      color || '#8B235E',
      goal_amount,
      raised_amount || 0,
      donors || 0,
      status || 'active',
      days_left || null,
      start_date || null,
      end_date || null
    ]
  )
  return result.rows[0]
}

const updateCampaign = async (id, data) => {
  const {
    title, description, category, location, color,
    goal_amount, raised_amount, donors, status,
    days_left, start_date, end_date, is_active
  } = data

  const result = await pool.query(
    `UPDATE campaigns SET
      title=$1, description=$2, category=$3, location=$4, color=$5,
      goal_amount=$6, raised_amount=$7, donors=$8, status=$9,
      days_left=$10, start_date=$11, end_date=$12, is_active=$13, updated_at=NOW()
     WHERE id=$14 RETURNING *`,
    [
      title,
      description || '',
      category || 'General',
      location || 'India',
      color || '#8B235E',
      goal_amount,
      raised_amount || 0,
      donors || 0,
      status || 'active',
      days_left || null,
      start_date || null,
      end_date || null,
      is_active !== false,
      id
    ]
  )
  return result.rows[0]
}

const updateRaisedAmount = async (id, amount) => {
  const result = await pool.query(
    'UPDATE campaigns SET raised_amount = raised_amount + $1, updated_at=NOW() WHERE id = $2 RETURNING *',
    [amount, id]
  )
  return result.rows[0]
}

const deleteCampaign = async (id) => {
  await pool.query('DELETE FROM campaigns WHERE id = $1', [id])
}

module.exports = {
  getAllCampaigns,
  getCampaignById,
  getActiveCampaigns,
  createCampaign,
  updateCampaign,
  updateRaisedAmount,
  deleteCampaign
}