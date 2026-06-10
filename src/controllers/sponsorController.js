const pool = require('../config/db')
const Razorpay = require('razorpay')
const crypto = require('crypto')
const {
  createSponsor,
  getAllSponsors,
  getSponsorById,
  updateSponsorStatus,
  deleteSponsorById
} = require('../models/sponsorModel')

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
})

// Create sponsor order
const createSponsorOrder = async (request, reply) => {
  const {
    name, email, phone, pan_number, passport_number,
    date_of_birth, donor_category, sponsor_type,
    donation_type, amount, address_line1, city, state,
    country, pincode, message
  } = request.body

  try {
    const sponsor = await createSponsor({
      name, email, phone, pan_number, passport_number,
      date_of_birth, donor_category, sponsor_type,
      donation_type: donation_type || 'one-time',
      amount, address_line1, city, state,
      country: country || 'India', pincode, message
    })

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: `sponsor_${sponsor.id}`,
      notes: { sponsor_id: sponsor.id, sponsor_type, donor: name }
    })

    await pool.query(
      'UPDATE sponsors SET razorpay_order_id=$1 WHERE id=$2',
      [order.id, sponsor.id]
    ).catch(() => {})

    return reply.code(201).send({
      razorpay_order_id: order.id,
      sponsor_id: sponsor.id,
      amount: order.amount,
      currency: order.currency
    })
  } catch (err) {
    console.log('CREATE SPONSOR ORDER ERROR:', err.message)
    return reply.code(500).send({ message: 'Error creating sponsor order', error: err.message })
  }
}

// Verify sponsor payment
const verifySponsorPayment = async (request, reply) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, sponsor_id } = request.body
  try {
    const body = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return reply.code(400).send({ message: 'Invalid payment signature' })
    }

    await updateSponsorStatus(razorpay_order_id, razorpay_payment_id, 'completed')

    const sponsor = await getSponsorById(sponsor_id)
    return reply.send({
      message: 'Sponsor payment verified successfully',
      sponsor,
      receipt_url: null
    })
  } catch (err) {
    console.log('VERIFY SPONSOR PAYMENT ERROR:', err.message)
    return reply.code(500).send({ message: 'Error verifying payment', error: err.message })
  }
}

// Get all sponsors
const getSponsors = async (request, reply) => {
  try {
    const filters = {
      search:       request.query.search       || '',
      status:       request.query.status       || 'all',
      sponsor_type: request.query.sponsor_type || 'all',
      date_from:    request.query.date_from    || '',
      date_to:      request.query.date_to      || '',
      page:         request.query.page         || 1,
      limit:        request.query.limit        || 20,
    }
    const data = await getAllSponsors(filters)
    return reply.send({ success: true, ...data })
  } catch (err) {
    return reply.code(500).send({ success: false, message: 'Error fetching sponsors', error: err.message })
  }
}

// Get single sponsor
const getSponsor = async (request, reply) => {
  try {
    const sponsor = await getSponsorById(request.params.id)
    if (!sponsor) return reply.code(404).send({ message: 'Sponsor not found' })
    return reply.send({ success: true, sponsor })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching sponsor', error: err.message })
  }
}

// Delete sponsor
const deleteSponsor = async (request, reply) => {
  try {
    const deleted = await deleteSponsorById(request.params.id)
    if (!deleted) return reply.code(404).send({ message: 'Sponsor not found' })
    return reply.send({ success: true, message: 'Sponsor deleted successfully' })
  } catch (err) {
    return reply.code(500).send({ message: 'Error deleting sponsor', error: err.message })
  }
}

module.exports = {
  createSponsorOrder,
  verifySponsorPayment,
  getSponsors,
  getSponsor,
  deleteSponsor
}