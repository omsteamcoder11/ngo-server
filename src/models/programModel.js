const pool = require('../config/db')

// Get all programs
const getAllPrograms = async () => {
  const result = await pool.query(
    'SELECT * FROM programs ORDER BY created_at DESC'
  )
  return result.rows
}

// Get program by id
const getProgramById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM programs WHERE id = $1',
    [id]
  )
  return result.rows[0]
}

// Get active programs
const getActivePrograms = async () => {
  const result = await pool.query(
    'SELECT * FROM programs WHERE is_active = true ORDER BY created_at DESC'
  )
  return result.rows
}

// Create program
const createProgram = async (title, description, category, location, start_date, end_date, budget) => {
  const result = await pool.query(
    'INSERT INTO programs (title, description, category, location, start_date, end_date, budget) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
    [title, description, category, location, start_date, end_date, budget]
  )
  return result.rows[0]
}

// Update program
const updateProgram = async (id, title, description, category, location, start_date, end_date, budget, is_active) => {
  const result = await pool.query(
    'UPDATE programs SET title=$1, description=$2, category=$3, location=$4, start_date=$5, end_date=$6, budget=$7, is_active=$8 WHERE id=$9 RETURNING *',
    [title, description, category, location, start_date, end_date, budget, is_active, id]
  )
  return result.rows[0]
}

// Delete program
const deleteProgram = async (id) => {
  await pool.query('DELETE FROM programs WHERE id = $1', [id])
}

module.exports = { getAllPrograms, getProgramById, getActivePrograms, createProgram, updateProgram, deleteProgram }