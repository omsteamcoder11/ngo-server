const pool = require('../config/db')

const volunteerModel = {

  async create(data) {
    const result = await pool.query(
      `INSERT INTO volunteers (
        name, email, phone, age, gender, city,
        occupation, languages, area_of_interest,
        availability, special_skills, message,
        how_did_you_hear, status
      ) VALUES (
        $1,$2,$3,$4,$5,$6,
        $7,$8,$9,
        $10,$11,$12,
        $13,'pending'
      ) RETURNING *`,
      [
        data.name, data.email, data.phone, data.age,
        data.gender, data.city, data.occupation ?? null,
        data.languages ?? [], data.area_of_interest,
        data.availability, data.special_skills ?? null,
        data.message ?? null, data.how_did_you_hear ?? null,
      ]
    )
    return result.rows[0]
  },

  async getAll() {
    const result = await pool.query(
      `SELECT * FROM volunteers ORDER BY created_at DESC`
    )
    return result.rows
  },

  async getById(id) {
    const result = await pool.query(
      `SELECT * FROM volunteers WHERE id = $1`,
      [Number(id)]
    )
    return result.rows[0] || null
  },

  async updateStatus(id, status) {
    const result = await pool.query(
      `UPDATE volunteers SET status = $1 WHERE id = $2 RETURNING *`,
      [status, Number(id)]
    )
    return result.rows[0] || null
  },

  async getByAreaOfInterest(area) {
    const result = await pool.query(
      `SELECT * FROM volunteers WHERE area_of_interest = $1 ORDER BY created_at DESC`,
      [area]
    )
    return result.rows
  },
}

module.exports = { volunteerModel }