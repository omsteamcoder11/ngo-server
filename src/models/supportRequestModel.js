const pool = require('../config/db')
const redis = require('../config/redis')

const CACHE_TTL = 60

const getAllSupportRequests = async (filters = {}) => {
  const {
    search = '', type = 'all', status = 'all',
    date_from = '', date_to = '', page = 1, limit = 20,
  } = filters

  const pageNum  = Math.max(1, parseInt(page))
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)))
  const offset   = (pageNum - 1) * limitNum

  const cacheKey = `support_requests:${JSON.stringify(filters)}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached)
  } catch (err) {
    console.warn('Redis get error (non-fatal):', err.message)
  }

  const conditions = []
  const values     = []
  let idx = 1

  if (search.trim()) {
    conditions.push(`(name ILIKE $${idx} OR phone ILIKE $${idx} OR email ILIKE $${idx})`)
    values.push(`%${search.trim()}%`); idx++
  }
  if (type   !== 'all') { conditions.push(`type = $${idx}`);   values.push(type);   idx++ }
  if (status !== 'all') { conditions.push(`status = $${idx}`); values.push(status); idx++ }
  if (date_from) { conditions.push(`created_at >= $${idx}::date`);                          values.push(date_from); idx++ }
  if (date_to)   { conditions.push(`created_at <= ($${idx}::date + interval '1 day')`);     values.push(date_to);   idx++ }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const dataQuery = `
    SELECT * FROM support_requests
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${idx} OFFSET $${idx + 1}
  `
  const countQuery = `SELECT COUNT(*) AS total FROM support_requests ${whereClause}`
  const statsQuery = `
    SELECT
      COUNT(*)                                                                          AS total,
      COUNT(*) FILTER (WHERE type = 'callback')                                        AS total_callbacks,
      COUNT(*) FILTER (WHERE type = 'donation')                                        AS total_donations,
      COUNT(*) FILTER (WHERE status = 'pending')                                       AS pending,
      COUNT(*) FILTER (WHERE status = 'contacted')                                     AS contacted,
      COUNT(*) FILTER (WHERE status = 'completed')                                     AS completed,
      COALESCE(SUM(amount) FILTER (WHERE type = 'donation' AND payment_status = 'completed'), 0) AS total_donated
    FROM support_requests
  `

  const [dataResult, countResult, statsResult] = await Promise.all([
    pool.query(dataQuery, [...values, limitNum, offset]),
    pool.query(countQuery, values),
    pool.query(statsQuery),
  ])

  const total = parseInt(countResult.rows[0].total)
  const stats = statsResult.rows[0]

  const response = {
    support_requests: dataResult.rows,
    pagination: {
      total, page: pageNum, limit: limitNum,
      total_pages: Math.ceil(total / limitNum),
      has_next: pageNum < Math.ceil(total / limitNum),
      has_prev: pageNum > 1,
    },
    stats: {
      total:           parseInt(stats.total),
      total_callbacks: parseInt(stats.total_callbacks),
      total_donations: parseInt(stats.total_donations),
      pending:         parseInt(stats.pending),
      contacted:       parseInt(stats.contacted),
      completed:       parseInt(stats.completed),
      total_donated:   parseFloat(stats.total_donated),
    },
  }

  try {
    await redis.set(cacheKey, JSON.stringify(response), { EX: CACHE_TTL })
  } catch (err) {
    console.warn('Redis set error (non-fatal):', err.message)
  }

  return response
}

const createSupportRequest = async (data) => {
  const {
    name, phone, email = null, type,
    amount = null, donate_towards = null,
    razorpay_order_id = null, razorpay_payment_id = null,
    payment_status = 'pending', notes = null,
  } = data

  const result = await pool.query(
    `INSERT INTO support_requests (
      name, phone, email, type, amount, donate_towards,
      razorpay_order_id, razorpay_payment_id, payment_status, notes
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [name, phone, email, type, amount, donate_towards,
     razorpay_order_id, razorpay_payment_id, payment_status, notes]
  )

  try {
    const keys = await redis.keys('support_requests:*')
    if (keys.length > 0) await redis.del(keys)
  } catch (err) {
    console.warn('Redis invalidation error (non-fatal):', err.message)
  }

  return result.rows[0]
}

const getSupportRequestById = async (id) => {
  const cacheKey = `support_request:${id}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached)
  } catch (err) {
    console.warn('Redis get error (non-fatal):', err.message)
  }

  const result = await pool.query('SELECT * FROM support_requests WHERE id = $1', [id])
  const row = result.rows[0] || null

  if (row) {
    try {
      await redis.set(cacheKey, JSON.stringify(row), { EX: CACHE_TTL })
    } catch (err) {
      console.warn('Redis set error (non-fatal):', err.message)
    }
  }
  return row
}

const updateSupportRequestStatus = async (id, status, admin_notes = null) => {
  const result = await pool.query(
    `UPDATE support_requests SET status = $1, admin_notes = $2, updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [status, admin_notes, id]
  )

  try {
    const keys = await redis.keys('support_requests:*')
    if (keys.length > 0) await redis.del(keys)
    await redis.del(`support_request:${id}`)
  } catch (err) {
    console.warn('Redis invalidation error (non-fatal):', err.message)
  }

  return result.rows[0] || null
}

const updatePaymentStatus = async (id, razorpay_payment_id, payment_status) => {
  const result = await pool.query(
    `UPDATE support_requests
     SET razorpay_payment_id = $1, payment_status = $2, updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [razorpay_payment_id, payment_status, id]
  )

  try {
    const keys = await redis.keys('support_requests:*')
    if (keys.length > 0) await redis.del(keys)
    await redis.del(`support_request:${id}`)
  } catch (err) {
    console.warn('Redis invalidation error (non-fatal):', err.message)
  }

  return result.rows[0] || null
}

const deleteSupportRequestById = async (id) => {
  const check = await pool.query(
    'SELECT id FROM support_requests WHERE id = $1', [parseInt(id)]
  )
  if (check.rows.length === 0) return null

  await pool.query('DELETE FROM support_requests WHERE id = $1', [parseInt(id)])

  try {
    const keys = await redis.keys('support_requests:*')
    if (keys.length > 0) await redis.del(keys)
    await redis.del(`support_request:${id}`)
  } catch (err) {
    console.warn('Redis invalidation error (non-fatal):', err.message)
  }

  return check.rows[0]
}

module.exports = {
  getAllSupportRequests,
  createSupportRequest,
  getSupportRequestById,
  updateSupportRequestStatus,
  updatePaymentStatus,
  deleteSupportRequestById,
}