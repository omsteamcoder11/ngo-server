const pool = require('../config/db')

const createVolunteer = async ({
  first_name, last_name, email, phone, state, city, interests,
  dob, gender, area_of_interest, availability, occupation, prior_experience
}) => {
  const result = await pool.query(
    `INSERT INTO volunteers 
      (first_name, last_name, email, phone, state, city, interests,
       dob, gender, area_of_interest, availability, occupation, prior_experience)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING id`,
    [
      first_name, last_name, email, phone, state, city, interests,
      dob || null, gender || null, area_of_interest || null,
      availability || null, occupation || null, prior_experience || null
    ]
  )
  return result.rows[0]
}

const getVolunteers = async ({ search = '', page = 1, limit = 20 }) => {
  const offset = (page - 1) * limit
  const s = `%${search}%`
  const [data, count] = await Promise.all([
    pool.query(
      `SELECT * FROM volunteers
       WHERE first_name ILIKE $1 OR last_name ILIKE $1
          OR email ILIKE $1 OR phone ILIKE $1 OR city ILIKE $1
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [s, limit, offset]
    ),
    pool.query(
      `SELECT COUNT(*) FROM volunteers
       WHERE first_name ILIKE $1 OR last_name ILIKE $1
          OR email ILIKE $1 OR phone ILIKE $1 OR city ILIKE $1`,
      [s]
    )
  ])
  return { rows: data.rows, total: parseInt(count.rows[0].count) }
}

const deleteVolunteer = async (id) => {
  await pool.query('DELETE FROM volunteers WHERE id = $1', [id])
}

module.exports = { createVolunteer, getVolunteers, deleteVolunteer }