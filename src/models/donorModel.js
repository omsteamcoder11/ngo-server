const pool = require('../config/db')

const getAllDonors = async () => {
  const result = await pool.query('SELECT * FROM donors ORDER BY created_at DESC')
  return result.rows
}

const getDonorById = async (id) => {
  const result = await pool.query('SELECT * FROM donors WHERE id = $1', [id])
  return result.rows[0]
}

const createDonor = async (data) => {
  const {
    name, email, phone, date_of_birth,
    address_line1, city, state, pincode, country,
    pan_number, passport_number, donor_category
  } = data

  const result = await pool.query(
    `INSERT INTO donors 
    (name, email, phone, date_of_birth,
     address_line1, city, state, pincode, country,
     pan_number, passport_number, donor_category) 
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) 
    RETURNING *`,
    [name, email, phone, date_of_birth,
     address_line1, city, state, pincode, country,
     pan_number, passport_number, donor_category]
  )
  return result.rows[0]
}

const updateDonor = async (id, name, email, phone, address_line1, donor_category) => {
  const result = await pool.query(
    `UPDATE donors 
     SET name=$1, email=$2, phone=$3, address_line1=$4, donor_category=$5
     WHERE id=$6 RETURNING *`,
    [name, email, phone, address_line1, donor_category, id]
  )
  return result.rows[0]
}

const deleteDonor = async (id) => {
  await pool.query('DELETE FROM donors WHERE id = $1', [id])
}

const upsertDonorByEmail = async (data) => {
  const {
    name, email, phone, date_of_birth, donation_type,
    address_line1, city, state, pincode, country,
    pan_number, passport_number, donor_category
  } = data

  const existing = await pool.query(
    'SELECT * FROM donors WHERE email = $1', [email]
  )

  if (existing.rows.length > 0) {
    const result = await pool.query(
      `UPDATE donors SET
        name=$1, phone=$2, date_of_birth=$3,
        address_line1=$4, city=$5, state=$6,
        pincode=$7, country=$8, pan_number=$9,
        passport_number=$10, donor_category=$11
      WHERE email=$12 RETURNING *`,
      [name, phone, date_of_birth,
       address_line1, city, state,
       pincode, country, pan_number,
       passport_number, donor_category, email]
    )
    return result.rows[0]
  } else {
    const result = await pool.query(
      `INSERT INTO donors 
      (name, email, phone, date_of_birth,
       address_line1, city, state, pincode, country,
       pan_number, passport_number, donor_category)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *`,
      [name, email, phone, date_of_birth,
       address_line1, city, state, pincode, country,
       pan_number, passport_number, donor_category]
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
