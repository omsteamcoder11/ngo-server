const pool = require('../config/db')

const createMediaInquiry = async ({ name, email, media_outlet, message }) => {
  const result = await pool.query(
    `INSERT INTO media_inquiries (name, email, media_outlet, message, status, created_at)
     VALUES ($1, $2, $3, $4, 'pending', NOW())
     RETURNING *`,
    [name, email, media_outlet, message]
  )
  return result.rows[0]
}

const getAllMediaInquiries = async () => {
  const result = await pool.query(
    `SELECT * FROM media_inquiries ORDER BY created_at DESC`
  )
  return result.rows
}

const getMediaInquiryById = async (id) => {
  const result = await pool.query(
    `SELECT * FROM media_inquiries WHERE id = $1`,
    [id]
  )
  return result.rows[0]
}

const updateMediaInquiryStatus = async (id, status) => {
  const result = await pool.query(
    `UPDATE media_inquiries SET status = $1 WHERE id = $2 RETURNING *`,
    [status, id]
  )
  return result.rows[0]
}

const deleteMediaInquiry = async (id) => {
  await pool.query(`DELETE FROM media_inquiries WHERE id = $1`, [id])
}

module.exports = {
  createMediaInquiry,
  getAllMediaInquiries,
  getMediaInquiryById,
  updateMediaInquiryStatus,
  deleteMediaInquiry,
}