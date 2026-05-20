const pool = require('../config/db')

// ── Create Registration ──
const createRegistration = async (data) => {
  const { event_id, event_title, name, email, phone, message } = data
  const result = await pool.query(
    `INSERT INTO registrations
      (event_id, event_title, name, email, phone, message, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending', NOW())
     RETURNING *`,
    [event_id, event_title, name, email, phone, message || '']
  )
  return result.rows[0]
}

// ── Get All Registrations ──
const getAllRegistrations = async () => {
  const result = await pool.query(
    `SELECT r.*, e.title as event_name, e.date as event_date, e.category
     FROM registrations r
     LEFT JOIN events e ON r.event_id = e.id
     ORDER BY r.created_at DESC`
  )
  return result.rows
}

// ── Get Registrations by Event ──
const getRegistrationsByEvent = async (event_id) => {
  const result = await pool.query(
    `SELECT * FROM registrations
     WHERE event_id = $1
     ORDER BY created_at DESC`,
    [event_id]
  )
  return result.rows
}

// ── Update Registration Status ──
const updateRegistrationStatus = async (id, status) => {
  const result = await pool.query(
    `UPDATE registrations SET status = $1 WHERE id = $2 RETURNING *`,
    [status, id]
  )
  return result.rows[0]
}

// ── Delete Registration ──
const deleteRegistration = async (id) => {
  await pool.query('DELETE FROM registrations WHERE id = $1', [id])
}

module.exports = {
  createRegistration,
  getAllRegistrations,
  getRegistrationsByEvent,
  updateRegistrationStatus,
  deleteRegistration
}