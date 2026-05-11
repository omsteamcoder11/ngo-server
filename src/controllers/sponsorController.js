const puppeteer = require('puppeteer')
const Razorpay = require('razorpay')
const crypto = require('crypto')

const {
  getAllSponsors,
  getSponsorById,
  getSponsorByEmail,
  getSponsorByOrderId,
  getSponsorByIdempotencyKey,
  createSponsor,
  markSponsorPaid,
  markSponsorFailed,
  updateSponsor,
  deleteSponsor,
} = require('../models/sponsorModel')

// ─── Razorpay Instance ───────────────────────────────────────────────────────

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
})

// ─── Validation Helper ───────────────────────────────────────────────────────

const validateSponsorBody = (body) => {
  const errors = []
  const { name, email, phone, address, city, pan_number,
    date_of_birth, donor_category, pincode, state,
    country, monthly_amount, dpdp_consent } = body

  if (!name?.trim()) errors.push('name is required')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('valid email is required')

  // Phone: Indian 10-digit OR international format for NRI/foreign
  if (donor_category === 'indian') {
    if (!/^[6-9]\d{9}$/.test(phone)) errors.push('valid 10-digit Indian mobile required')
  } else {
    if (!/^\+?[\d\s\-().]{7,20}$/.test(phone)) errors.push('valid international phone required')
  }

  if (!address?.trim()) errors.push('address is required')
  if (!city?.trim()) errors.push('city is required')
  if (!pan_number?.trim()) errors.push('PAN number is required')
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan_number?.toUpperCase())) errors.push('invalid PAN format')
  if (!date_of_birth) errors.push('date of birth is required')

  if (donor_category === 'indian') {
    if (!state?.trim()) errors.push('state is required for Indian donors')
    if (!/^\d{6}$/.test(pincode)) errors.push('valid 6-digit pincode required')
  } else {
    if (!country?.trim()) errors.push('country is required for NRI/foreign donors')
    if (!pincode?.trim()) errors.push('postal/ZIP code is required')
  }

  const amount = Number(monthly_amount)
  if (!amount || amount < 100) errors.push('minimum donation amount is ₹100')
  if (amount > 1000000) errors.push('maximum donation amount is ₹10,00,000')

  if (!dpdp_consent) errors.push('DPDP data consent is required')

  if (body.is_company) {
    if (!body.company_name?.trim()) errors.push('company name is required')
    if (!body.gst_number?.trim()) errors.push('GST number is required')
    if (!/^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(body.gst_number?.toUpperCase()))
      errors.push('invalid GST number format')
  }

  return errors
}

// ─── Create Razorpay Order (One-Time) ────────────────────────────────────────

const createOrder = async (request, reply) => {
  try {
    const { amount, currency = 'INR', receipt } = request.body

    const parsedAmount = Number(amount)
    if (!parsedAmount || parsedAmount < 100) {
      return reply.code(400).send({ message: 'Minimum amount is ₹100' })
    }
    if (parsedAmount > 1000000) {
      return reply.code(400).send({ message: 'Maximum amount is ₹10,00,000' })
    }

    const order = await razorpay.orders.create({
      amount: Math.round(parsedAmount * 100), // paise
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
    })

    return reply.code(201).send({ order_id: order.id, amount: order.amount, currency: order.currency })
  } catch (err) {
    return reply.code(500).send({ message: 'Error creating Razorpay order', error: err.message })
  }
}

// ─── Create Razorpay Subscription (Monthly) ──────────────────────────────────

const createSubscription = async (request, reply) => {
  try {
    const { plan_amount, child_id, child_name } = request.body

    const parsedAmount = Number(plan_amount)
    if (!parsedAmount || parsedAmount < 100) {
      return reply.code(400).send({ message: 'Minimum monthly amount is ₹100' })
    }

    // Create a one-time plan for this amount
    const plan = await razorpay.plans.create({
      period: 'monthly',
      interval: 1,
      item: {
        name: `Monthly Sponsorship - ${child_name}`,
        amount: Math.round(parsedAmount * 100),
        currency: 'INR',
        description: `Monthly sponsorship for child ID ${child_id}`,
      },
    })

    const subscription = await razorpay.subscriptions.create({
      plan_id: plan.id,
      customer_notify: 1,
      total_count: 12, // 12 months
      notes: {
        child_id: String(child_id),
        child_name,
      },
    })

    return reply.code(201).send({
      subscription_id: subscription.id,
      plan_id: plan.id,
      status: subscription.status,
    })
 } catch (err) {
    console.log('VERIFY ERROR:', JSON.stringify(err))
    return reply.code(500).send({ message: 'Error verifying payment', error: err.message })
}
}

// ─── Verify Payment & Save Sponsor ───────────────────────────────────────────
const verifyPayment = async (request, reply) => {
  console.log('VERIFY BODY:', JSON.stringify(request.body))
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      sponsor_data,
    } = request.body

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return reply.code(400).send({ message: 'Missing payment verification fields' })
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      await markSponsorFailed(razorpay_order_id).catch(() => {})
      return reply.code(400).send({ message: 'Payment verification failed. Invalid signature.' })
    }

    const validationErrors = validateSponsorBody(sponsor_data)
    console.log('VALIDATION ERRORS:', validationErrors)
    if (validationErrors.length > 0) {
      return reply.code(400).send({ message: 'Validation failed', errors: validationErrors })
    }

    const idempotencyKey = `${razorpay_order_id}_${razorpay_payment_id}`
    const existing = await getSponsorByIdempotencyKey(idempotencyKey)
    console.log('EXISTING:', existing)
    if (existing) {
      return reply.send({
        message: 'Payment already processed',
        sponsor: sanitizeSponsor(existing),
        receipt_number: existing.receipt_number,
      })
    }

    console.log('CREATING SPONSOR...')
    const sponsor = await createSponsor({
      ...sponsor_data,
      pan_number: sponsor_data.pan_number?.toUpperCase(),
      gst_number: sponsor_data.gst_number?.toUpperCase() || null,
      order_id: razorpay_order_id,
      idempotency_key: idempotencyKey,
    })
    console.log('SPONSOR CREATED:', sponsor)

    const paid = await markSponsorPaid({
      order_id: razorpay_order_id,
      payment_id: razorpay_payment_id,
      signature: razorpay_signature,
    })
    console.log('MARKED PAID:', paid)

    return reply.code(201).send({
      message: 'Payment verified and sponsor saved successfully',
      sponsor: sanitizeSponsor(paid),
      receipt_number: paid.receipt_number,
    })
  } catch (err) {
    console.log('VERIFY ERROR:', err.message, err.stack)
    return reply.code(500).send({ message: 'Error verifying payment', error: err.message })
  }
}

// ─── Verify Subscription Payment ─────────────────────────────────────────────

const verifySubscription = async (request, reply) => {
  try {
    const {
      razorpay_subscription_id,
      razorpay_payment_id,
      razorpay_signature,
      sponsor_data,
    } = request.body

    if (!razorpay_subscription_id || !razorpay_payment_id || !razorpay_signature) {
      return reply.code(400).send({ message: 'Missing subscription verification fields' })
    }

    // ✅ HMAC SHA256 for subscription
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_payment_id}|${razorpay_subscription_id}`)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return reply.code(400).send({ message: 'Subscription verification failed. Invalid signature.' })
    }

    const validationErrors = validateSponsorBody(sponsor_data)
    if (validationErrors.length > 0) {
      return reply.code(400).send({ message: 'Validation failed', errors: validationErrors })
    }

    const idempotencyKey = `${razorpay_subscription_id}_${razorpay_payment_id}`
    const existing = await getSponsorByIdempotencyKey(idempotencyKey)
    if (existing) {
      return reply.send({
        message: 'Subscription already processed',
        sponsor: sanitizeSponsor(existing),
        receipt_number: existing.receipt_number,
      })
    }

    const sponsor = await createSponsor({
      ...sponsor_data,
      pan_number: sponsor_data.pan_number?.toUpperCase(),
      gst_number: sponsor_data.gst_number?.toUpperCase() || null,
      subscription_id: razorpay_subscription_id,
      idempotency_key: idempotencyKey,
      donation_type: 'monthly',
    })

    const paid = await markSponsorPaid({
      order_id: razorpay_subscription_id,
      payment_id: razorpay_payment_id,
      signature: razorpay_signature,
    })

    return reply.code(201).send({
      message: 'Subscription verified and sponsor saved successfully',
      sponsor: sanitizeSponsor(paid),
      receipt_number: paid.receipt_number,
    })
  } catch (err) {
    return reply.code(500).send({ message: 'Error verifying subscription', error: err.message })
  }
}

// ─── Generate 80G Receipt ─────────────────────────────────────────────────────
const getReceipt = async (request, reply) => {
  try {
    const sponsor = await getSponsorById(request.params.id)
    if (!sponsor) return reply.code(404).send({ message: 'Sponsor not found' })
    if (sponsor.status !== 'success') return reply.code(400).send({ message: 'Payment not completed' })

    const dateStr = new Date(sponsor.payment_captured_at || sponsor.created_at)
      .toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })

    const html = generateReceiptHTML(sponsor, dateStr)

    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' }
    })
    await browser.close()

    reply.header('Content-Type', 'application/pdf')
    reply.header('Content-Disposition', `attachment; filename="Receipt_${sponsor.receipt_number}.pdf"`)
    return reply.send(pdf)
  } catch (err) {
    return reply.code(500).send({ message: 'Error generating receipt', error: err.message })
  }
}

// ─── Receipt HTML Generator ───────────────────────────────────────────────────

const generateReceiptHTML = (s, dateStr) => `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Receipt - ${s.receipt_number}</title>
  <style>
    body{font-family:Arial,sans-serif;padding:40px;color:#333;max-width:650px;margin:0 auto}
    .header{text-align:center;border-bottom:3px solid #2563eb;padding-bottom:20px;margin-bottom:24px}
    .header h1{color:#2563eb;font-size:24px;margin:0 0 4px}
    .badge{background:#eff6ff;color:#2563eb;padding:4px 14px;border-radius:20px;font-size:12px;display:inline-block;margin-top:10px;font-weight:bold}
    .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:13px}
    .label{color:#888;font-weight:600}.value{font-weight:bold;text-align:right;max-width:60%}
    .amount-box{background:#eff6ff;border-radius:12px;padding:16px;text-align:center;margin:20px 0}
    .amount{font-size:32px;color:#2563eb;font-weight:900;margin:0}
    .notice{background:#fefce8;border:1px solid #fde68a;border-radius:8px;padding:12px;font-size:11px;color:#92400e;margin:16px 0;line-height:1.6}
    .footer{margin-top:24px;font-size:11px;color:#aaa;text-align:center;border-top:1px solid #eee;padding-top:16px;line-height:1.8}
  </style>
</head>
<body>
  <div class="header">
    <h1>ChildSave NGO</h1>
    <p>Sponsorship Receipt</p>
    <p style="font-size:12px;color:#555">Reg. No: ${process.env.NGO_REG_NUMBER} | 80G Reg: ${process.env.NGO_80G_NUMBER}</p>
    <span class="badge">80G Tax Exemption Eligible</span>
  </div>
  <div class="row"><span class="label">Receipt No.</span><span class="value">${s.receipt_number}</span></div>
  <div class="row"><span class="label">Payment ID</span><span class="value">${s.payment_id}</span></div>
  <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
  <div class="row"><span class="label">Sponsor Name</span><span class="value">${s.name}</span></div>
  <div class="row"><span class="label">Email</span><span class="value">${s.email}</span></div>
  <div class="row"><span class="label">Phone</span><span class="value">${s.phone}</span></div>
  <div class="row"><span class="label">Date of Birth</span><span class="value">${s.date_of_birth}</span></div>
  <div class="row"><span class="label">PAN</span><span class="value">${s.pan_number}</span></div>
  <div class="row"><span class="label">Address</span><span class="value">${s.address}, ${s.city}, ${s.state || s.country} - ${s.pincode}</span></div>
  <div class="row"><span class="label">Donor Type</span><span class="value">${s.donor_type}</span></div>
  <div class="row"><span class="label">Donor Category</span><span class="value">${s.donor_category?.toUpperCase()}</span></div>
  ${s.is_company ? `
  <div class="row"><span class="label">Company</span><span class="value">${s.company_name}</span></div>
  <div class="row"><span class="label">GST</span><span class="value">${s.gst_number}</span></div>` : ''}
  <div class="row"><span class="label">Sponsored Child</span><span class="value">${s.child_name} (#${s.child_id})</span></div>
  <div class="row"><span class="label">Sponsorship Type</span><span class="value">${s.donation_type === 'monthly' ? 'Monthly' : 'One-Time'}</span></div>
  <div class="amount-box">
    <p class="amount">₹${s.monthly_amount}</p>
    <p style="font-size:12px;color:#666;margin-top:4px">Total Amount Donated</p>
  </div>
  ${s.donor_category === 'foreign' ? `
  <div class="notice">⚠️ FCRA Notice: This donation has been received in compliance with the Foreign Contribution (Regulation) Act, 2010. FCRA Reg. No: ${process.env.NGO_FCRA_NUMBER}</div>` : ''}
  <div class="notice">
    This receipt is eligible for tax deduction under Section 80G of the Income Tax Act, 1961.
    Form 10BE will be issued by 31st May of the following financial year. Please retain this for your records.
  </div>
  <div class="footer">
    <p style="font-weight:bold;color:#333">ChildSave NGO | ${process.env.NGO_EMAIL} | ${process.env.NGO_PHONE}</p>
    <p>Registered under Section 80G of the Income Tax Act, 1961</p>
    <p>This is a computer-generated receipt and does not require a physical signature.</p>
    <p style="margin-top:8px;color:#2563eb;font-weight:bold">Thank you for changing a child's life! 💙</p>
  </div>
</body>
</html>`

// ─── Strip sensitive fields before sending to client ─────────────────────────

const sanitizeSponsor = (sponsor) => {
  if (!sponsor) return null
  const { signature, idempotency_key, ...safe } = sponsor
  return safe
}

// ─── CRUD (existing) ──────────────────────────────────────────────────────────

const getSponsors = async (request, reply) => {
  try {
    const sponsors = await getAllSponsors()
    return reply.send({ sponsors: sponsors.map(sanitizeSponsor) })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching sponsors', error: err.message })
  }
}

const getSponsor = async (request, reply) => {
  try {
    const sponsor = await getSponsorById(request.params.id)
    if (!sponsor) return reply.code(404).send({ message: 'Sponsor not found' })
    return reply.send({ sponsor: sanitizeSponsor(sponsor) })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching sponsor', error: err.message })
  }
}

const addSponsor = async (request, reply) => {
  try {
    const errors = validateSponsorBody(request.body)
    if (errors.length > 0) return reply.code(400).send({ message: 'Validation failed', errors })
    const existing = await getSponsorByEmail(request.body.email)
    if (existing) return reply.code(400).send({ message: 'Sponsor already exists with this email' })
    const sponsor = await createSponsor(request.body)
    return reply.code(201).send({ message: 'Sponsor created successfully', sponsor: sanitizeSponsor(sponsor) })
  } catch (err) {
    return reply.code(500).send({ message: 'Error creating sponsor', error: err.message })
  }
}

const editSponsor = async (request, reply) => {
  try {
    const sponsor = await updateSponsor(request.params.id, request.body)
    if (!sponsor) return reply.code(404).send({ message: 'Sponsor not found' })
    return reply.send({ message: 'Sponsor updated successfully', sponsor: sanitizeSponsor(sponsor) })
  } catch (err) {
    return reply.code(500).send({ message: 'Error updating sponsor', error: err.message })
  }
}

const removeSponsor = async (request, reply) => {
  try {
    await deleteSponsor(request.params.id)
    return reply.send({ message: 'Sponsor deleted successfully' })
  } catch (err) {
    return reply.code(500).send({ message: 'Error deleting sponsor', error: err.message })
  }
}

module.exports = {
  getSponsors, getSponsor, addSponsor, editSponsor, removeSponsor,
  createOrder, createSubscription,
  verifyPayment, verifySubscription,
  getReceipt,
}