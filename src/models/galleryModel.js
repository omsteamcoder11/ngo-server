const pool = require('../config/db')

const getAllGalleryImages = async () => {
  const result = await pool.query(
    'SELECT * FROM gallery ORDER BY created_at DESC'
  )
  return result.rows
}

const getGalleryImageById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM gallery WHERE id = $1', [id]
  )
  return result.rows[0]
}

const createGalleryImage = async (data) => {
  const { title, image_url, category } = data
  const result = await pool.query(
    `INSERT INTO gallery (title, image_url, category, created_at)
     VALUES ($1, $2, $3, NOW()) RETURNING *`,
    [title || '', image_url, category || 'General']
  )
  return result.rows[0]
}

const updateGalleryImageById = async (id, data) => {
  const { title, image_url, category } = data
  const result = await pool.query(
    `UPDATE gallery SET title = $1, image_url = $2, category = $3 WHERE id = $4 RETURNING *`,
    [title, image_url, category, id]
  )
  return result.rows[0]
}

const deleteGalleryImage = async (id) => {
  await pool.query('DELETE FROM gallery WHERE id = $1', [id])
}

module.exports = {
  getAllGalleryImages,
  getGalleryImageById,
  createGalleryImage,
  updateGalleryImageById,
  deleteGalleryImage
}