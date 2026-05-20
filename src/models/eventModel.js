const pool = require('../config/db')

const getAllEvents = async (category) => {
  let query = 'SELECT * FROM events WHERE is_active = true'
  const params = []

  if (category && category !== 'all') {
    query += ' AND category = $1'
    params.push(category)
  }

  query += ' ORDER BY date ASC'
  const result = await pool.query(query, params)
  return result.rows
}

const getEventById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM events WHERE id = $1', [id]
  )
  return result.rows[0]
}

const createEvent = async (data) => {
  const {
    title, description, date, time,
    location, category, image_url,
    button_label, button_href, is_active
  } = data

  const result = await pool.query(
    `INSERT INTO events
      (title, description, date, time, location, category,
       image_url, button_label, button_href, is_active, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
     RETURNING *`,
    [
      title,
      description   || '',
      date,
      time          || '10:00 AM',
      location      || '',
      category      || 'upcoming',
      image_url     || '',
      button_label  || 'Learn More',
      button_href   || '#',
      is_active !== false
    ]
  )
  return result.rows[0]
}

const updateEvent = async (id, data) => {
  const {
    title, description, date, time,
    location, category, image_url,
    button_label, button_href, is_active
  } = data

  const result = await pool.query(
    `UPDATE events SET
      title=$1, description=$2, date=$3, time=$4,
      location=$5, category=$6, image_url=$7,
      button_label=$8, button_href=$9, is_active=$10,
      updated_at=NOW()
     WHERE id=$11 RETURNING *`,
    [
      title,
      description   || '',
      date,
      time          || '10:00 AM',
      location      || '',
      category      || 'upcoming',
      image_url     || '',
      button_label  || 'Learn More',
      button_href   || '#',
      is_active !== false,
      id
    ]
  )
  return result.rows[0]
}

const deleteEvent = async (id) => {
  await pool.query('DELETE FROM events WHERE id = $1', [id])
}

module.exports = {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent
}