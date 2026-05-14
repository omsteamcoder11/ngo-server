const pool = require('../config/db')

const getDashboardStats = async (request, reply) => {
  try {
    const [
      donationStats,
      campaignStats,
      donorCount,
      volunteerCount,
      childrenCount,
      recentDonations,
      topCampaigns,
      monthlyDonations
    ] = await Promise.all([

      // Total donations & amount
      pool.query(`
        SELECT 
          COUNT(*) as total_donations,
          COALESCE(SUM(CASE WHEN status='completed' THEN amount ELSE 0 END), 0) as total_raised,
          COALESCE(SUM(CASE WHEN status='completed' AND DATE_TRUNC('month', donated_at) = DATE_TRUNC('month', NOW()) THEN amount ELSE 0 END), 0) as this_month,
          COUNT(CASE WHEN status='completed' THEN 1 END) as completed,
          COUNT(CASE WHEN status='pending' THEN 1 END) as pending,
          COUNT(CASE WHEN status='failed' THEN 1 END) as failed
        FROM donations
      `),

      // Campaign stats
      pool.query(`
        SELECT
          COUNT(*) as total,
          COUNT(CASE WHEN status='active' THEN 1 END) as active,
          COUNT(CASE WHEN status='urgent' THEN 1 END) as urgent,
          COUNT(CASE WHEN status='completed' THEN 1 END) as completed,
          COALESCE(SUM(goal_amount), 0) as total_goal,
          COALESCE(SUM(raised_amount), 0) as total_raised
        FROM campaigns
      `),

      // Total unique donors
      pool.query(`SELECT COUNT(DISTINCT donor_id) as total FROM donations WHERE status='completed'`),

      // Volunteers
      pool.query(`SELECT COUNT(*) as total FROM volunteers`),

      // Children
      pool.query(`SELECT COUNT(*) as total FROM children`),

      // Recent 5 donations
      pool.query(`
        SELECT d.amount, d.status, d.payment_method, d.donated_at,
               dn.name as donor_name, dn.email as donor_email
        FROM donations d
        LEFT JOIN donors dn ON d.donor_id = dn.id
        ORDER BY d.donated_at DESC
        LIMIT 5
      `),

      // Top 4 campaigns by progress
      pool.query(`
        SELECT title, goal_amount, raised_amount, status, color,
          CASE WHEN goal_amount > 0 THEN ROUND((raised_amount / goal_amount) * 100) ELSE 0 END as progress
        FROM campaigns
        ORDER BY progress DESC
        LIMIT 4
      `),

      // Monthly donations last 6 months
      pool.query(`
        SELECT 
          TO_CHAR(DATE_TRUNC('month', donated_at), 'Mon') as month,
          COALESCE(SUM(CASE WHEN status='completed' THEN amount ELSE 0 END), 0) as amount,
          COUNT(*) as count
        FROM donations
        WHERE donated_at >= NOW() - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', donated_at)
        ORDER BY DATE_TRUNC('month', donated_at)
      `)
    ])

    return reply.send({
      donations: donationStats.rows[0],
      campaigns: campaignStats.rows[0],
      donors: donorCount.rows[0],
      volunteers: volunteerCount.rows[0],
      children: childrenCount.rows[0],
      recentDonations: recentDonations.rows,
      topCampaigns: topCampaigns.rows,
      monthlyDonations: monthlyDonations.rows
    })

  } catch (err) {
    console.error('DASHBOARD ERROR:', err)
    return reply.code(500).send({ message: 'Error fetching dashboard stats', error: err.message })
  }
}

module.exports = { getDashboardStats }