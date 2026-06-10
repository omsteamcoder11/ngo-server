const pool = require('../config/db')

const createSponsor = async (data) => {
  const {
    name, email, phone, pan_number, passport_number,
    date_of_birth, donor_category, sponsor_type,
    donation_type, amount, address_line1, city, state,
    country, pincode, message
  } = data

  const result = await pool.query(
    `INSERT INTO sponsors (
      name, email, phone, pan_number, passport_number,
      date_of_birth, donor_category, sponsor_type,
      donation_type, amount, address_line1, city, state,
      country, pincode, message
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16
    ) RETURNING *`,
    [
      name, email, phone, pan_number, passport_number,
      date_of_birth, donor_category, sponsor_type,
      donation_type, amount, address_line1, city, state,
      country, pincode, message
    ]
  )
  return result.rows[0]
}

const getAllSponsors = async (filters = {}) => {
  const {
    search = '', status = 'all', sponsor_type = 'all',
    date_from = '', date_to = '', page = 1, limit = 20
  } = filters

  const pageNum  = Math.max(1, parseInt(page))
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)))
  const offset   = (pageNum - 1) * limitNum

  const conditions = []
  const values = []
  let idx = 1

  if (search.trim()) {
    conditions.push(`(name ILIKE $${idx} OR email ILIKE $${idx} OR phone ILIKE $${idx})`)
    values.push(`%${search.trim()}%`); idx++
  }
  if (status !== 'all') {
    conditions.push(`status = $${idx}`)
    values.push(status); idx++
  }
  if (sponsor_type !== 'all') {
    conditions.push(`sponsor_type = $${idx}`)
    values.push(sponsor_type); idx++
  }
  if (date_from) {
    conditions.push(`sponsored_at >= $${idx}::date`)
    values.push(date_from); idx++
  }
  if (date_to) {
    conditions.push(`sponsored_at <= ($${idx}::date + interval '1 day')`)
    values.push(date_to); idx++
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const dataQuery = `
    SELECT * FROM sponsors
    ${whereClause}
    ORDER BY sponsored_at DESC
    LIMIT $${idx} OFFSET $${idx + 1}
  `

  const countQuery = `SELECT COUNT(*) AS total FROM sponsors ${whereClause}`

  const statsQuery = `
    SELECT
      COUNT(*)                                                    AS total_sponsors,
      COUNT(*) FILTER (WHERE status = 'completed')               AS completed,
      COUNT(*) FILTER (WHERE status = 'pending')                 AS pending,
      COALESCE(SUM(amount) FILTER (WHERE status = 'completed'),0) AS total_amount
    FROM sponsors
  `

  const [dataResult, countResult, statsResult] = await Promise.all([
    pool.query(dataQuery, [...values, limitNum, offset]),
    pool.query(countQuery, values),
    pool.query(statsQuery),
  ])

  return {
    sponsors: dataResult.rows,
    pagination: {
      total: parseInt(countResult.rows[0].total),
      page: pageNum,
      limit: limitNum,
      total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limitNum),
    },
    stats: {
      total_sponsors: parseInt(statsResult.rows[0].total_sponsors),
      completed:      parseInt(statsResult.rows[0].completed),
      pending:        parseInt(statsResult.rows[0].pending),
      total_amount:   parseFloat(statsResult.rows[0].total_amount),
    }
  }
}

const getSponsorById = async (id) => {
  const result = await pool.query('SELECT * FROM sponsors WHERE id = $1', [id])
  return result.rows[0]
}

const updateSponsorStatus = async (razorpay_order_id, razorpay_payment_id, status) => {
  const result = await pool.query(
    `UPDATE sponsors SET 
      status=$1, razorpay_payment_id=$2
    WHERE razorpay_order_id=$3 RETURNING *`,
    [status, razorpay_payment_id, razorpay_order_id]
  )
  return result.rows[0]
}

const deleteSponsorById = async (id) => {
  const check = await pool.query('SELECT id FROM sponsors WHERE id = $1', [parseInt(id)])
  if (check.rows.length === 0) return null
  await pool.query('DELETE FROM sponsors WHERE id = $1', [parseInt(id)])
  return check.rows[0]
}

module.exports = {
  createSponsor,
  getAllSponsors,
  getSponsorById,
  updateSponsorStatus,
  deleteSponsorById
}