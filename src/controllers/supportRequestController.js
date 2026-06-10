const Razorpay = require('razorpay')
const crypto   = require('crypto')
const {
  getAllSupportRequests,
  createSupportRequest,
  getSupportRequestById,
  updateSupportRequestStatus,
  updatePaymentStatus,
  deleteSupportRequestById,
} = require('../models/supportRequestModel')

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
})

// GET ALL — admin
const getSupportRequests = async (request, reply) => {
  try {
    const filters = {
      search:    request.query.search    || '',
      type:      request.query.type      || 'all',
      status:    request.query.status    || 'all',
      date_from: request.query.date_from || '',
      date_to:   request.query.date_to   || '',
      page:      request.query.page      || 1,
      limit:     request.query.limit     || 20,
    }
    const data = await getAllSupportRequests(filters)
    return reply.send({ success: true, ...data })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error fetching support requests', error: err.message })
  }
}

// GET ONE — admin
const getSupportRequest = async (request, reply) => {
  try {
    const row = await getSupportRequestById(request.params.id)
    if (!row) return reply.code(404).send({ success: false, message: 'Not found' })
    return reply.send({ success: true, support_request: row })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error fetching support request', error: err.message })
  }
}

// CREATE CALLBACK REQUEST — public
const submitCallbackRequest = async (request, reply) => {
  const { name, phone, email, notes } = request.body
  if (!name || !phone) {
    return reply.code(400).send({ success: false, message: 'Name and phone are required' })
  }
  try {
    const row = await createSupportRequest({ name, phone, email, type: 'callback', notes })
    return reply.code(201).send({ success: true, message: 'We will call you within 24 hours!', support_request: row })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error saving request', error: err.message })
  }
}

// CREATE RAZORPAY ORDER — public
const createDonationOrder = async (request, reply) => {
  const { name, phone, email, amount, donate_towards } = request.body
  if (!name || !phone || !amount) {
    return reply.code(400).send({ success: false, message: 'Name, phone and amount are required' })
  }
  try {
    const order = await razorpay.orders.create({
      amount:   Math.round(parseFloat(amount) * 100),
      currency: 'INR',
      receipt:  `support_${Date.now()}`,
    })

    const row = await createSupportRequest({
      name, phone, email, type: 'donation',
      amount: parseFloat(amount), donate_towards,
      razorpay_order_id: order.id,
      payment_status: 'pending',
    })

    return reply.code(201).send({
      success: true,
      order_id:          order.id,
      razorpay_key:      process.env.RAZORPAY_KEY_ID,
      support_request_id: row.id,
    })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error creating order', error: err.message })
  }
}

// VERIFY PAYMENT — public
const verifyDonationPayment = async (request, reply) => {
  const { support_request_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = request.body
  try {
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return reply.code(400).send({ success: false, message: 'Invalid payment signature' })
    }

    const row = await updatePaymentStatus(support_request_id, razorpay_payment_id, 'completed')
    return reply.send({ success: true, message: 'Payment verified! Thank you 🙏', support_request: row })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error verifying payment', error: err.message })
  }
}

// UPDATE STATUS — admin
const updateStatus = async (request, reply) => {
  const { status, admin_notes } = request.body
  try {
    const row = await updateSupportRequestStatus(request.params.id, status, admin_notes)
    if (!row) return reply.code(404).send({ success: false, message: 'Not found' })
    return reply.send({ success: true, message: 'Status updated', support_request: row })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error updating status', error: err.message })
  }
}

// DELETE — admin
const deleteSupportRequest = async (request, reply) => {
  try {
    const deleted = await deleteSupportRequestById(request.params.id)
    if (!deleted) return reply.code(404).send({ success: false, message: 'Not found' })
    return reply.send({ success: true, message: 'Deleted successfully' })
  } catch (err) {
    request.log.error(err)
    return reply.code(500).send({ success: false, message: 'Error deleting', error: err.message })
  }
}

module.exports = {
  getSupportRequests,
  getSupportRequest,
  submitCallbackRequest,
  createDonationOrder,
  verifyDonationPayment,
  updateStatus,
  deleteSupportRequest,
}