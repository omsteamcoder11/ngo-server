const Razorpay = require('razorpay')
const crypto = require('crypto')
const { createPaymentTransaction, updatePaymentStatus } = require('../models/paymentModel')
const { createDonation, getDonationById } = require('../models/donationModel')

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
})

const createOrder = async (request, reply) => {
  const {
    donor_id, amount, donation_type, currency = 'INR', campaign_id, notes,
    donor_phone, pan_number, passport_number, dob, donor_type, donor_category,
    company_name, gst_number, address_line1, city, state, country, pincode
  } = request.body

  try {
    const donation = await createDonation(
      donor_id, amount, 'razorpay', campaign_id || null, notes || null,
      {
        donor_phone, pan_number, passport_number, dob, donor_type, donor_category,
        company_name, gst_number, address_line1, city, state, country, pincode,
        donation_type
      }
    )

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency,
      receipt: `receipt_${donation.id}`,
      notes: { donation_id: donation.id, donor_id, donation_type }
    })

    await createPaymentTransaction({
      donation_id: donation.id,
      razorpay_order_id: order.id,
      razorpay_payment_id: null,
      razorpay_signature: null,
      amount,
      currency,
      status: 'pending',
      gateway_response: order
    })

    return reply.code(201).send({
      razorpay_order_id: order.id,
      donation_id: donation.id,
      amount: order.amount,
      currency: order.currency
    })
  } catch (err) {
    console.log('CREATE ORDER ERROR:', JSON.stringify(err))
    return reply.code(500).send({ message: 'Error creating order', error: err.message })
  }
}

const verifyPayment = async (request, reply) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, donation_id } = request.body
  try {
    const body = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex')
    if (expectedSignature !== razorpay_signature) {
      return reply.code(400).send({ message: 'Invalid payment signature' })
    }
    await updatePaymentStatus(razorpay_order_id, 'completed')
    await require('../config/db').query(
      `UPDATE donations SET status='completed', razorpay_order_id=$1, razorpay_payment_id=$2 WHERE id=$3`,
      [razorpay_order_id, razorpay_payment_id, donation_id]
    )
    const donation = await getDonationById(donation_id)
    return reply.send({ message: 'Payment verified successfully', donation, receipt_url: null })
  } catch (err) {
    console.log('VERIFY PAYMENT ERROR:', err.message)
    return reply.code(500).send({ message: 'Error verifying payment', error: err.message })
  }
}

module.exports = { createOrder, verifyPayment }