const pool = require('../config/db')

// Get all donors
const getAllDonors = async () => {
  const result = await pool.query(
    'SELECT * FROM donors ORDER BY created_at DESC'
  )
  return result.rows
}

// Get donor by id
const getDonorById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM donors WHERE id = $1',
    [id]
  )
  return result.rows[0]
}

// Create donor with all fields
const createDonor = async (data) => {
  const {
    name, email, phone, donor_type,
    date_of_birth, gender,
    address_line1, city, state, pincode, country,
    pan_number, passport_number,
    is_company, company_name, gst_number, company_pan,
    donor_category
  } = data

  const result = await pool.query(
    `INSERT INTO donors 
    (name, email, phone, donor_type,
     date_of_birth, gender,
     address_line1, city, state, pincode, country,
     pan_number, passport_number,
     is_company, company_name, gst_number, company_pan,
     donor_category) 
    VALUES 
    ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) 
    RETURNING *`,
    [
      name, email, phone, donor_type,
      date_of_birth, gender,
      address_line1, city, state, pincode, country,
      pan_number, passport_number,
      is_company, company_name, gst_number, company_pan,
      donor_category
    ]
  )
  return result.rows[0]
}

// Update donor — fixed: now includes donor_category and all fields
const updateDonor = async (id, name, email, phone, address_line1, donor_type, donor_category) => {
  const result = await pool.query(
    `UPDATE donors 
     SET name=$1, email=$2, phone=$3, address_line1=$4, donor_type=$5, donor_category=$6
     WHERE id=$7 
     RETURNING *`,
    [name, email, phone, address_line1, donor_type, donor_category, id]
  )
  return result.rows[0]
}

// Delete donor
const deleteDonor = async (id) => {
  await pool.query('DELETE FROM donors WHERE id = $1', [id])
}

// Upsert donor by email
const upsertDonorByEmail = async (data) => {
  const {
    name, email, phone, donor_type, date_of_birth,
    address_line1, city, state, pincode, country,
    pan_number, donor_category, is_company,
    company_name, gst_number
  } = data

  const existing = await pool.query(
    'SELECT * FROM donors WHERE email = $1',
    [email]
  )

  if (existing.rows.length > 0) {
    const result = await pool.query(
      `UPDATE donors SET
        name=$1, phone=$2, donor_type=$3,
        date_of_birth=$4, address_line1=$5,
        city=$6, state=$7, pincode=$8, country=$9,
        pan_number=$10, donor_category=$11,
        is_company=$12, company_name=$13, gst_number=$14
      WHERE email=$15 RETURNING *`,
      [
        name, phone, donor_type, date_of_birth,
        address_line1, city, state, pincode, country,
        pan_number, donor_category, is_company,
        company_name, gst_number, email
      ]
    )
    return result.rows[0]
  } else {
    const result = await pool.query(
      `INSERT INTO donors 
      (name, email, phone, donor_type, date_of_birth,
       address_line1, city, state, pincode, country,
       pan_number, donor_category, is_company,
       company_name, gst_number)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [
        name, email, phone, donor_type, date_of_birth,
        address_line1, city, state, pincode, country,
        pan_number, donor_category, is_company,
        company_name, gst_number
      ]
    )
    return result.rows[0]
  }
}

module.exports = {
  getAllDonors,
  getDonorById,
  createDonor,
  updateDonor,
  deleteDonor,
  upsertDonorByEmail
}