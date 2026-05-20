const pool = require('../config/db')
const redis = require('../config/redis')

const CACHE_TTL = 60

const getAllDonations = async (filters = {}) => {
  const {
    search = '', status = 'all', method = 'all',
    donor_type = 'all', category = 'all', donation_type = 'all',
    date_from = '', date_to = '', page = 1, limit = 20
  } = filters

  const pageNum = Math.max(1, parseInt(page))
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)))
  const offset = (pageNum - 1) * limitNum

  const cacheKey = `donations:${JSON.stringify(filters)}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached)
  } catch (err) {
    console.warn('Redis get error (non-fatal):', err.message)
  }

  const conditions = []
  const values = []
  let idx = 1

  if (search.trim()) {
    conditions.push(`(d.name ILIKE $${idx} OR d.email ILIKE $${idx} OR d.phone ILIKE $${idx} OR d.pan_number ILIKE $${idx} OR don.donor_phone ILIKE $${idx} OR don.pan_number ILIKE $${idx})`)
    values.push(`%${search.trim()}%`); idx++
  }
  if (status !== 'all')        { conditions.push(`don.status = $${idx}`);                                          values.push(status);        idx++ }
  if (method !== 'all')        { conditions.push(`don.payment_method = $${idx}`);                                  values.push(method);        idx++ }
  if (donor_type !== 'all')    { conditions.push(`(don.donor_type = $${idx} OR d.donor_type = $${idx})`);          values.push(donor_type);    idx++ }
  if (category !== 'all')      { conditions.push(`(don.donor_category = $${idx} OR d.donor_category = $${idx})`); values.push(category);      idx++ }
  if (donation_type !== 'all') { conditions.push(`don.donation_type = $${idx}`);                                   values.push(donation_type); idx++ }
  if (date_from)               { conditions.push(`don.donated_at >= $${idx}::date`);                               values.push(date_from);     idx++ }
  if (date_to)                 { conditions.push(`don.donated_at <= ($${idx}::date + interval '1 day')`);          values.push(date_to);       idx++ }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const dataQuery = `
    SELECT
      don.id, don.donor_id, don.amount, don.payment_method, don.status,
      don.donated_at, don.razorpay_order_id, don.razorpay_payment_id,
      don.receipt_url, don.notes, don.campaign_id,
      d.name                                                               AS donor_name,
      d.email                                                              AS donor_email,
      COALESCE(NULLIF(don.donor_phone, ''), d.phone)                       AS donor_phone,
      COALESCE(NULLIF(don.pan_number, ''), d.pan_number)                   AS pan_number,
      COALESCE(don.dob, d.date_of_birth)                                   AS dob,
      COALESCE(NULLIF(don.passport_number, ''), d.passport_number)         AS passport_number,
      COALESCE(NULLIF(don.donor_type, ''), d.donor_type)                   AS donor_type,
      COALESCE(NULLIF(don.donor_category, ''), d.donor_category)           AS donor_category,
      don.donation_type,
      COALESCE(NULLIF(don.company_name, ''), d.company_name)               AS company_name,
      COALESCE(NULLIF(don.gst_number, ''), d.gst_number)                   AS gst_number,
      COALESCE(NULLIF(don.address_line1, ''), d.address_line1)             AS address_line1,
      COALESCE(NULLIF(don.city, ''), d.city)                               AS city,
      COALESCE(NULLIF(don.state, ''), d.state)                             AS state,
      COALESCE(NULLIF(don.country, ''), d.country)                         AS country,
      COALESCE(NULLIF(don.pincode, ''), d.pincode)                         AS pincode,
      d.is_company, d.total_donated, d.is_active, d.created_at            AS donor_created_at
    FROM donations don
    LEFT JOIN donors d ON don.donor_id = d.id
    ${whereClause}
    ORDER BY don.donated_at DESC
    LIMIT $${idx} OFFSET $${idx + 1}
  `

  const countQuery = `SELECT COUNT(*) AS total FROM donations don LEFT JOIN donors d ON don.donor_id = d.id ${whereClause}`

  const statsQuery = `
    SELECT
      COUNT(*)                                                               AS total_donations,
      COUNT(*) FILTER (WHERE status = 'completed')                          AS completed,
      COUNT(*) FILTER (WHERE status = 'pending')                            AS pending,
      COUNT(*) FILTER (WHERE status = 'failed')                             AS failed,
      COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0)          AS total_amount,
      COALESCE(SUM(amount) FILTER (WHERE donation_type = 'monthly'  AND status = 'completed'), 0) AS monthly_amount,
      COALESCE(SUM(amount) FILTER (WHERE donation_type = 'one-time' AND status = 'completed'), 0) AS onetime_amount,
      COUNT(DISTINCT donor_id)                                               AS unique_donors
    FROM donations
  `

  const [dataResult, countResult, statsResult] = await Promise.all([
    pool.query(dataQuery, [...values, limitNum, offset]),
    pool.query(countQuery, values),
    pool.query(statsQuery)
  ])

  const total = parseInt(countResult.rows[0].total)
  const stats = statsResult.rows[0]

  const response = {
    donations: dataResult.rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      total_pages: Math.ceil(total / limitNum),
      has_next: pageNum < Math.ceil(total / limitNum),
      has_prev: pageNum > 1
    },
    stats: {
      total_donations: parseInt(stats.total_donations),
      completed:       parseInt(stats.completed),
      pending:         parseInt(stats.pending),
      failed:          parseInt(stats.failed),
      total_amount:    parseFloat(stats.total_amount),
      monthly_amount:  parseFloat(stats.monthly_amount),
      onetime_amount:  parseFloat(stats.onetime_amount),
      unique_donors:   parseInt(stats.unique_donors)
    }
  }

  try {
    await redis.set(cacheKey, JSON.stringify(response), { EX: CACHE_TTL })
  } catch (err) {
    console.warn('Redis set error (non-fatal):', err.message)
  }

  return response
}

const getDonationsByDonor = async (donor_id) => {
  const result = await pool.query(
    'SELECT * FROM donations WHERE donor_id = $1 ORDER BY donated_at DESC',
    [donor_id]
  )
  return result.rows
}

const createDonation = async (donor_id, amount, payment_method, campaign_id, notes, donorDetails = {}) => {
  const {
    donor_phone = null, pan_number = null, passport_number = null,
    dob = null, donor_type = null, donor_category = null,
    company_name = null, gst_number = null, address_line1 = null,
    city = null, state = null, country = null, pincode = null,
    donation_type = 'one-time'
  } = donorDetails

  const result = await pool.query(
    `INSERT INTO donations (
      donor_id, amount, payment_method, campaign_id, notes,
      donor_phone, pan_number, passport_number, dob,
      donor_type, donor_category, donation_type,
      company_name, gst_number,
      address_line1, city, state, country, pincode
    ) VALUES (
      $1,$2,$3,$4,$5,
      $6,$7,$8,$9,
      $10,$11,$12,
      $13,$14,
      $15,$16,$17,$18,$19
    ) RETURNING *`,
    [
      donor_id, amount, payment_method, campaign_id, notes,
      donor_phone, pan_number, passport_number, dob,
      donor_type, donor_category, donation_type,
      company_name, gst_number,
      address_line1, city, state, country, pincode
    ]
  )

  await pool.query(
    'UPDATE donors SET total_donated = total_donated + $1 WHERE id = $2',
    [amount, donor_id]
  )

  try {
    const keys = await redis.keys('donations:*')
    if (keys.length > 0) await redis.del(keys)
  } catch (err) {
    console.warn('Redis invalidation error (non-fatal):', err.message)
  }

  return result.rows[0]
}

const getDonationById = async (id) => {
  const cacheKey = `donation:${id}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached)
  } catch (err) {
    console.warn('Redis get error (non-fatal):', err.message)
  }

  const result = await pool.query(
    `SELECT
      don.id, don.donor_id, don.amount, don.payment_method, don.status,
      don.donated_at, don.razorpay_order_id, don.razorpay_payment_id,
      don.receipt_url, don.notes, don.campaign_id,
      d.name                                                             AS donor_name,
      d.email                                                            AS donor_email,
      COALESCE(NULLIF(don.donor_phone, ''), d.phone)                     AS donor_phone,
      COALESCE(NULLIF(don.pan_number, ''), d.pan_number)                 AS pan_number,
      COALESCE(don.dob, d.date_of_birth)                                 AS dob,
      COALESCE(NULLIF(don.passport_number, ''), d.passport_number)       AS passport_number,
      COALESCE(NULLIF(don.donor_type, ''), d.donor_type)                 AS donor_type,
      COALESCE(NULLIF(don.donor_category, ''), d.donor_category)         AS donor_category,
      don.donation_type,
      COALESCE(NULLIF(don.company_name, ''), d.company_name)             AS company_name,
      COALESCE(NULLIF(don.gst_number, ''), d.gst_number)                 AS gst_number,
      COALESCE(NULLIF(don.address_line1, ''), d.address_line1)           AS address_line1,
      COALESCE(NULLIF(don.city, ''), d.city)                             AS city,
      COALESCE(NULLIF(don.state, ''), d.state)                           AS state,
      COALESCE(NULLIF(don.country, ''), d.country)                       AS country,
      COALESCE(NULLIF(don.pincode, ''), d.pincode)                       AS pincode,
      d.is_company, d.total_donated, d.is_active, d.created_at          AS donor_created_at
    FROM donations don
    LEFT JOIN donors d ON don.donor_id = d.id
    WHERE don.id = $1`,
    [id]
  )

  const donation = result.rows[0] || null
  if (donation) {
    try {
      await redis.set(cacheKey, JSON.stringify(donation), { EX: CACHE_TTL })
    } catch (err) {
      console.warn('Redis set error (non-fatal):', err.message)
    }
  }
  return donation
}

// ── Delete Donation ──
const deleteDonationById = async (id) => {
  const check = await pool.query(
    'SELECT id, donor_id, amount FROM donations WHERE id = $1',
    [parseInt(id)]
  )
  if (check.rows.length === 0) return null

  const { donor_id, amount } = check.rows[0]

  // Step 1 — delete payment_transactions first (foreign key fix)
  await pool.query(
    'DELETE FROM payment_transactions WHERE donation_id = $1',
    [parseInt(id)]
  )

  // Step 2 — now safe to delete the donation
  await pool.query(
    'DELETE FROM donations WHERE id = $1',
    [parseInt(id)]
  )

  // Step 3 — subtract from donor's total_donated
  await pool.query(
    'UPDATE donors SET total_donated = GREATEST(total_donated - $1, 0) WHERE id = $2',
    [amount, donor_id]
  )

  // Step 4 — invalidate Redis cache
  try {
    const listKeys = await redis.keys('donations:*')
    if (listKeys.length > 0) await redis.del(listKeys)
    await redis.del(`donation:${id}`)
  } catch (err) {
    console.warn('Redis invalidation error (non-fatal):', err.message)
  }

  return check.rows[0]
}

module.exports = {
  getAllDonations,
  getDonationsByDonor,
  createDonation,
  getDonationById,
  deleteDonationById
}