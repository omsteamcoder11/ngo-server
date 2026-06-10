const { Pool } = require('pg')
require('dotenv').config()

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 10,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
})

pool.on('error', (err) => {
  console.error('Idle DB client error:', err.message)
})

pool.connect()
  .then(client => {
    console.log('PostgreSQL connected successfully!')
    client.release()
  })
  .catch((err) => console.error('Database connection error:', err.message))

module.exports = pool