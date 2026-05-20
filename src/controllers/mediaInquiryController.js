const {
  createMediaInquiry,
  getAllMediaInquiries,
  getMediaInquiryById,
  updateMediaInquiryStatus,
  deleteMediaInquiry,
} = require('../models/mediaInquiryModel')

// POST /api/media-inquiries
const submitMediaInquiry = async (req, reply) => {
  try {
    const { name, email, media_outlet, message } = req.body

    if (!name || !email || !media_outlet || !message) {
      return reply.status(400).send({
        success: false,
        message: 'All fields are required.',
      })
    }

    const inquiry = await createMediaInquiry({
      name,
      email,
      media_outlet,
      message,
    })

    return reply.status(201).send({
      success: true,
      message: 'Inquiry submitted successfully.',
      data: inquiry,
    })
  } catch (error) {
    req.log.error(error)
    return reply.status(500).send({
      success: false,
      message: 'Internal server error.',
    })
  }
}

// GET /api/media-inquiries
const fetchAllMediaInquiries = async (req, reply) => {
  try {
    const inquiries = await getAllMediaInquiries()
    return reply.send({
      success: true,
      data: inquiries,
    })
  } catch (error) {
    req.log.error(error)
    return reply.status(500).send({
      success: false,
      message: 'Internal server error.',
    })
  }
}

// GET /api/media-inquiries/:id
const fetchMediaInquiryById = async (req, reply) => {
  try {
    const { id } = req.params
    const inquiry = await getMediaInquiryById(id)

    if (!inquiry) {
      return reply.status(404).send({
        success: false,
        message: 'Inquiry not found.',
      })
    }

    return reply.send({
      success: true,
      data: inquiry,
    })
  } catch (error) {
    req.log.error(error)
    return reply.status(500).send({
      success: false,
      message: 'Internal server error.',
    })
  }
}

// PATCH /api/media-inquiries/:id/status
const updateStatus = async (req, reply) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const allowed = ['pending', 'reviewed', 'resolved']
    if (!allowed.includes(status)) {
      return reply.status(400).send({
        success: false,
        message: `Status must be one of: ${allowed.join(', ')}`,
      })
    }

    const updated = await updateMediaInquiryStatus(id, status)

    if (!updated) {
      return reply.status(404).send({
        success: false,
        message: 'Inquiry not found.',
      })
    }

    return reply.send({
      success: true,
      message: 'Status updated.',
      data: updated,
    })
  } catch (error) {
    req.log.error(error)
    return reply.status(500).send({
      success: false,
      message: 'Internal server error.',
    })
  }
}

// DELETE /api/media-inquiries/:id
const removeMediaInquiry = async (req, reply) => {
  try {
    const { id } = req.params
    const existing = await getMediaInquiryById(id)

    if (!existing) {
      return reply.status(404).send({
        success: false,
        message: 'Inquiry not found.',
      })
    }

    await deleteMediaInquiry(id)
    return reply.send({
      success: true,
      message: 'Inquiry deleted.',
    })
  } catch (error) {
    req.log.error(error)
    return reply.status(500).send({
      success: false,
      message: 'Internal server error.',
    })
  }
}

module.exports = {
  submitMediaInquiry,
  fetchAllMediaInquiries,
  fetchMediaInquiryById,
  updateStatus,
  removeMediaInquiry,
}