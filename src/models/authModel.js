const pool = require('../config/db')

// Find user by email
const findUserByEmail = async (email) => {
  const result = await pool.query(
    'SELECT * FROM admin_users WHERE email = $1',
    [email]
  )
  return result.rows[0]
}

// Find user by id
const findUserById = async (id) => {
  const result = await pool.query(
    'SELECT id, name, email, role, is_active FROM admin_users WHERE id = $1',
    [id]
  )
  return result.rows[0]
}

// Create new user
const createUser = async (name, email, password, role) => {
  const result = await pool.query(
    'INSERT INTO admin_users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
    [name, email, password, role]
  )
  return result.rows[0]
}

module.exports = { findUserByEmail, findUserById, createUser }