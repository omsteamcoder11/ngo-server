const pool = require('../config/db')
const crypto = require('crypto')

// ─── Helpers ────────────────────────────────────────────────────────────────

const generateReceiptNumber = () => {
  const date = new Date()
  const yy = String(date.getFullYear()).slice(2)
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase()
  return `RCP${yy}${mm}${dd}-${rand}`
}

// ─── Queries ────────────────────────────────────────────────────────────────

const getAllSponsors = async () => {
  const result = await pool.query(
    `SELECT s.*, c.name AS child_name_ref
     FROM sponsors s
     LEFT JOIN children c ON s.child_id = c.id
     ORDER BY s.created_at DESC`
  )
  return result.rows
}

const getSponsorById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM sponsors WHERE id = $1', [id]
  )
  return result.rows[0] || null
}

const getSponsorByEmail = async (email) => {
  const result = await pool.query(
    'SELECT * FROM sponsors WHERE email = $1', [email]
  )
  return result.rows[0] || null
}

const getSponsorByOrderId = async (order_id) => {
  const result = await pool.query(
    'SELECT * FROM sponsors WHERE order_id = $1', [order_id]
  )
  return result.rows[0] || null
}

const getSponsorByIdempotencyKey = async (key) => {
  const result = await pool.query(
    'SELECT * FROM sponsors WHERE idempotency_key = $1', [key]
  )
  return result.rows[0] || null
}

// Create sponsor in PENDING state (before payment)
const createSponsor = async (data) => {
  const {
    name, email, phone, address, monthly_amount,
    child_id, child_name, pan_number, date_of_birth,
    city, state, country, pincode,
    donor_type, donor_category, is_company,
    company_name, gst_number, donation_type,
    order_id, subscription_id, idempotency_key,
    dpdp_consent
  } = data

  const receipt_number = generateReceiptNumber()

  const result = await pool.query(
    `INSERT INTO sponsors
      (name, email, phone, address, monthly_amount,
       child_id, child_name, pan_number, date_of_birth,
       city, state, country, pincode,
       donor_type, donor_category, is_company,
       company_name, gst_number, donation_type,
       order_id, subscription_id, idempotency_key,
       receipt_number, status, dpdp_consent)
     VALUES
      ($1,$2,$3,$4,$5,
       $6,$7,$8,$9,
       $10,$11,$12,$13,
       $14,$15,$16,
       $17,$18,$19,
       $20,$21,$22,
       $23,'pending',$24)
     RETURNING *`,
    [
      name, email, phone, address, monthly_amount,
      child_id, child_name, pan_number, date_of_birth,
      city, state, country, pincode,
      donor_type, donor_category, is_company,
      company_name || null, gst_number || null, donation_type,
      order_id || null, subscription_id || null, idempotency_key,
      receipt_number, dpdp_consent ?? false
    ]
  )
  return result.rows[0]
}

// Mark sponsor as paid after Razorpay verification
const markSponsorPaid = async ({ order_id, payment_id, signature }) => {
  const result = await pool.query(
    `UPDATE sponsors SET
       status = 'success',
       payment_id = $1,
       signature = $2,
       payment_captured_at = NOW()
     WHERE order_id = $3
     RETURNING *`,
    [payment_id, signature, order_id]
  )
  return result.rows[0] || null
}

// Mark sponsor as failed
const markSponsorFailed = async (order_id) => {
  const result = await pool.query(
    `UPDATE sponsors SET status = 'failed'
     WHERE order_id = $1 RETURNING *`,
    [order_id]
  )
  return result.rows[0] || null
}

const updateSponsor = async (id, data) => {
  const {
    name, email, phone, address, monthly_amount,
    child_id, child_name, pan_number, date_of_birth,
    city, state, country, pincode,
    donor_type, donor_category, is_company,
    company_name, gst_number, donation_type, is_active
  } = data

  const result = await pool.query(
    `UPDATE sponsors SET
      name=COALESCE($1,name), email=COALESCE($2,email), phone=COALESCE($3,phone),
      address=COALESCE($4,address), monthly_amount=COALESCE($5,monthly_amount),
      child_id=COALESCE($6,child_id), child_name=COALESCE($7,child_name),
      pan_number=COALESCE($8,pan_number), date_of_birth=COALESCE($9,date_of_birth),
      city=COALESCE($10,city), state=COALESCE($11,state), country=COALESCE($12,country),
      pincode=COALESCE($13,pincode), donor_type=COALESCE($14,donor_type),
      donor_category=COALESCE($15,donor_category), is_company=COALESCE($16,is_company),
      company_name=COALESCE($17,company_name), gst_number=COALESCE($18,gst_number),
      donation_type=COALESCE($19,donation_type),
      is_active=COALESCE($20,is_active)
     WHERE id=$21 RETURNING *`,
    [
      name, email, phone, address, monthly_amount,
      child_id, child_name, pan_number, date_of_birth,
      city, state, country, pincode,
      donor_type, donor_category, is_company,
      company_name || null, gst_number || null, donation_type,
      is_active,
      id
    ]
  )
  return result.rows[0] || null
}

const deleteSponsor = async (id) => {
  await pool.query('DELETE FROM sponsors WHERE id = $1', [id])
}

module.exports = {
  getAllSponsors,
  getSponsorById,
  getSponsorByEmail,
  getSponsorByOrderId,
  getSponsorByIdempotencyKey,
  createSponsor,
  markSponsorPaid,
  markSponsorFailed,
  updateSponsor,
  deleteSponsor,
}