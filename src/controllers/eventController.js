const path = require('path')
const fs = require('fs')
const {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent
} = require('../models/eventModel')

// ── Get All Events ──
const getEvents = async (request, reply) => {
  try {
    const category = request.query.category || 'all'
    const events = await getAllEvents(category)
    return reply.send({ success: true, events })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error fetching events',
      error: err.message
    })
  }
}

// ── Get Single Event ──
const getEvent = async (request, reply) => {
  try {
    const event = await getEventById(request.params.id)
    if (!event) return reply.code(404).send({
      success: false,
      message: 'Event not found'
    })
    return reply.send({ success: true, event })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error fetching event',
      error: err.message
    })
  }
}

// ── Create Event (with image upload) ──
const addEvent = async (request, reply) => {
  try {
    const data = await request.file()

    if (!data) {
      return reply.code(400).send({
        success: false,
        message: 'No file uploaded'
      })
    }

    const filename = `event_${Date.now()}${path.extname(data.filename)}`
    const uploadPath = path.join(__dirname, '../../uploads', filename)

    await new Promise((resolve, reject) => {
      const writeStream = fs.createWriteStream(uploadPath)
      data.file.pipe(writeStream)
      writeStream.on('finish', resolve)
      writeStream.on('error', reject)
    })

    const fields = data.fields
    const eventData = {
      title:        fields?.title?.value        || '',
      description:  fields?.description?.value  || '',
      date:         fields?.date?.value         || '',
      time:         fields?.time?.value         || '10:00 AM',
      location:     fields?.location?.value     || '',
      category:     fields?.category?.value     || 'upcoming',
      image_url:    `/uploads/${filename}`,
      button_label: fields?.button_label?.value || 'Learn More',
      button_href:  fields?.button_href?.value  || '#',
      is_active:    fields?.is_active?.value !== 'false'
    }

    const event = await createEvent(eventData)
    return reply.code(201).send({
      success: true,
      message: 'Event created successfully',
      event
    })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error creating event',
      error: err.message
    })
  }
}

// ── Update Event ──
const editEvent = async (request, reply) => {
  try {
    const existingEvent = await getEventById(request.params.id)
    if (!existingEvent) return reply.code(404).send({
      success: false,
      message: 'Event not found'
    })

    let image_url = existingEvent.image_url
    let fields = {}

    // Parse all parts from multipart
    const parts = request.parts()
    let fileBuffer = null
    let fileExt = ''

    for await (const part of parts) {
      if (part.file) {
        // It's a file
        const chunks = []
        for await (const chunk of part.file) {
          chunks.push(chunk)
        }
        if (chunks.length > 0 && part.filename) {
          fileBuffer = Buffer.concat(chunks)
          fileExt = path.extname(part.filename)
        }
      } else {
        // It's a field
        fields[part.fieldname] = part.value
      }
    }

    // If new file uploaded, save it
    if (fileBuffer && fileExt) {
      if (existingEvent.image_url?.startsWith('/uploads/')) {
        const oldPath = path.join(__dirname, '../../', existingEvent.image_url)
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath)
      }

      const filename = `event_${Date.now()}${fileExt}`
      const uploadPath = path.join(__dirname, '../../uploads', filename)
      fs.writeFileSync(uploadPath, fileBuffer)
      image_url = `/uploads/${filename}`
    }

    const eventData = {
      title:        fields.title        || existingEvent.title,
      description:  fields.description  || existingEvent.description,
      date:         fields.date         || existingEvent.date,
      time:         fields.time         || existingEvent.time,
      location:     fields.location     || existingEvent.location,
      category:     fields.category     || existingEvent.category,
      image_url,
      button_label: fields.button_label || existingEvent.button_label,
      button_href:  fields.button_href  || existingEvent.button_href,
      is_active:    fields.is_active !== undefined
        ? fields.is_active === 'true'
        : existingEvent.is_active
    }

    const event = await updateEvent(request.params.id, eventData)
    return reply.send({
      success: true,
      message: 'Event updated successfully',
      event
    })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error updating event',
      error: err.message
    })
  }
}

// ── Delete Event ──
const removeEvent = async (request, reply) => {
  try {
    const event = await getEventById(request.params.id)
    if (!event) return reply.code(404).send({
      success: false,
      message: 'Event not found'
    })

    if (event.image_url?.startsWith('/uploads/')) {
      const filePath = path.join(__dirname, '../../', event.image_url)
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    }

    await deleteEvent(request.params.id)
    return reply.send({
      success: true,
      message: 'Event deleted successfully'
    })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error deleting event',
      error: err.message
    })
  }
}

// ── Get ALL Events for Admin (including hidden) ──
const getAllEventsAdmin = async (request, reply) => {
  try {
    const pool = require('../config/db')
    const category = request.query.category || 'all'
    let query = 'SELECT * FROM events'
    const params = []
    if (category !== 'all') {
      query += ' WHERE category = $1'
      params.push(category)
    }
    query += ' ORDER BY date ASC'
    const result = await pool.query(query, params)
    return reply.send({ success: true, events: result.rows })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({
      success: false,
      message: 'Error fetching events',
      error: err.message
    })
  }
}

module.exports = {
  getEvents,
  getEvent,
  addEvent,
  editEvent,
  removeEvent,
  getAllEventsAdmin
}