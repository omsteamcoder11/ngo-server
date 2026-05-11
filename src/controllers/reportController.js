const pool = require('../config/db')

// Get dashboard summary
const getDashboardStats = async (request, reply) => {
  try {
    const totalDonors = await pool.query('SELECT COUNT(*) FROM donors')
    const totalDonations = await pool.query('SELECT SUM(amount) FROM donations')
    const totalSponsors = await pool.query('SELECT COUNT(*) FROM sponsors')
    const totalChildren = await pool.query('SELECT COUNT(*) FROM children')
    const sponsoredChildren = await pool.query('SELECT COUNT(*) FROM children WHERE is_sponsored = true')
    const totalPrograms = await pool.query('SELECT COUNT(*) FROM programs WHERE is_active = true')
    const totalCampaigns = await pool.query('SELECT COUNT(*) FROM campaigns WHERE is_active = true')
    const recentDonations = await pool.query(
      `SELECT donations.*, donors.name as donor_name 
       FROM donations 
       JOIN donors ON donations.donor_id = donors.id 
       ORDER BY donated_at DESC LIMIT 5`
    )

    return reply.send({
      stats: {
        total_donors: parseInt(totalDonors.rows[0].count),
        total_donations: parseFloat(totalDonations.rows[0].sum) || 0,
        total_sponsors: parseInt(totalSponsors.rows[0].count),
        total_children: parseInt(totalChildren.rows[0].count),
        sponsored_children: parseInt(sponsoredChildren.rows[0].count),
        total_programs: parseInt(totalPrograms.rows[0].count),
        total_campaigns: parseInt(totalCampaigns.rows[0].count),
      },
      recent_donations: recentDonations.rows
    })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching stats', error: err.message })
  }
}

// Get impact stats for website
const getImpactStats = async (request, reply) => {
  try {
    const totalChildren = await pool.query('SELECT COUNT(*) FROM children')
    const totalSponsors = await pool.query('SELECT COUNT(*) FROM sponsors')
    const totalDonations = await pool.query('SELECT SUM(amount) FROM donations')
    const totalPrograms = await pool.query('SELECT COUNT(*) FROM programs')

    return reply.send({
      children_helped: parseInt(totalChildren.rows[0].count),
      total_sponsors: parseInt(totalSponsors.rows[0].count),
      total_raised: parseFloat(totalDonations.rows[0].sum) || 0,
      total_programs: parseInt(totalPrograms.rows[0].count)
    })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching impact stats', error: err.message })
  }
}

module.exports = { getDashboardStats, getImpactStats }