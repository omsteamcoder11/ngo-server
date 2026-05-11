const pool = require('../config/db')

// Save payment transaction log
const createPaymentTransaction = async (data) => {
  const {
    donation_id,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    amount,
    currency,
    status,
    gateway_response
  } = data

  const result = await pool.query(
    `INSERT INTO payment_transactions
    (donation_id, razorpay_order_id, razorpay_payment_id,
     razorpay_signature, amount, currency, status, gateway_response)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    RETURNING *`,
    [
      donation_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      amount,
      currency,
      status,
      JSON.stringify(gateway_response)
    ]
  )
  return result.rows[0]
}

// Update payment status
const updatePaymentStatus = async (razorpay_order_id, status) => {
  const result = await pool.query(
    `UPDATE payment_transactions
     SET status=$1 WHERE razorpay_order_id=$2
     RETURNING *`,
    [status, razorpay_order_id]
  )
  return result.rows[0]
}

// Get payment by order id
const getPaymentByOrderId = async (razorpay_order_id) => {
  const result = await pool.query(
    'SELECT * FROM payment_transactions WHERE razorpay_order_id=$1',
    [razorpay_order_id]
  )
  return result.rows[0]
}

module.exports = {
  createPaymentTransaction,
  updatePaymentStatus,
  getPaymentByOrderId
}