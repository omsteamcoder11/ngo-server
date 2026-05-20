const pool = require('../config/db')

// Get all children
const getAllChildren = async () => {
  const result = await pool.query(
    `SELECT children.*, sponsors.name as sponsor_name 
     FROM children 
     LEFT JOIN sponsors ON children.sponsor_id = sponsors.id 
     ORDER BY children.created_at DESC`
  )
  return result.rows
}

// Get child by id
const getChildById = async (id) => {
  const result = await pool.query(
    `SELECT children.*, sponsors.name as sponsor_name 
     FROM children 
     LEFT JOIN sponsors ON children.sponsor_id = sponsors.id 
     WHERE children.id = $1`,
    [id]
  )
  return result.rows[0]
}

// Get unsponsored children
const getUnsponsoredChildren = async () => {
  const result = await pool.query(
    'SELECT * FROM children WHERE is_sponsored = false ORDER BY created_at DESC'
  )
  return result.rows
}

// Get sponsors of a child
const getChildSponsors = async (child_id) => {
  const result = await pool.query(
    `SELECT sponsors.*, 
            s.monthly_amount, s.donation_type, s.created_at as sponsored_at
     FROM sponsors
     INNER JOIN sponsors s ON s.child_id = $1
     WHERE s.child_id = $1
     ORDER BY s.created_at DESC`,
    [child_id]
  )
  return result.rows
}

// Create child
const createChild = async (name, age, gender, location, education, health_status, story, image_url, waiting_days, funded, price) => {
  const result = await pool.query(
    `INSERT INTO children 
     (name, age, gender, location, education, health_status, story, image_url, waiting_days, funded, price) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
     RETURNING *`,
    [name, age, gender, location, education, health_status, story, image_url, waiting_days || 0, funded || 0, price || 1500]
  )
  return result.rows[0]
}

// Update child
const updateChild = async (id, name, age, gender, location, education, health_status, story, image_url, waiting_days, funded, price) => {
  const result = await pool.query(
    `UPDATE children 
     SET name=$1, age=$2, gender=$3, location=$4, education=$5, 
         health_status=$6, story=$7, image_url=$8, 
         waiting_days=$9, funded=$10, price=$11
     WHERE id=$12 
     RETURNING *`,
    [name, age, gender, location, education, health_status, story, image_url, waiting_days || 0, funded || 0, price || 1500, id]
  )
  return result.rows[0]
}

// Update only image
const updateChildImage = async (id, image_url) => {
  const result = await pool.query(
    'UPDATE children SET image_url=$1 WHERE id=$2 RETURNING *',
    [image_url, id]
  )
  return result.rows[0]
}

// Assign sponsor to child
const assignSponsor = async (child_id, sponsor_id) => {
  const result = await pool.query(
    'UPDATE children SET sponsor_id=$1, is_sponsored=true WHERE id=$2 RETURNING *',
    [sponsor_id, child_id]
  )
  return result.rows[0]
}

// Delete child
const deleteChild = async (id) => {
  await pool.query('UPDATE sponsors SET child_id = NULL WHERE child_id = $1', [id])
  await pool.query('DELETE FROM children WHERE id = $1', [id])
}

module.exports = {
  getAllChildren, getChildById, getUnsponsoredChildren,
  getChildSponsors, createChild, updateChild,
  updateChildImage, assignSponsor, deleteChild
}