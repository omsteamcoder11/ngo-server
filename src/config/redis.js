const { createClient } = require('redis')
require('dotenv').config()

const redis = createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
})

redis.on('connect', () => console.log('Redis connected successfully!'))
redis.on('error', (err) => console.error('Redis error:', err))

redis.connect()

module.exports = redis