const path = require('path')
const fs = require('fs')
const {
  getAllChildren, getChildById, getUnsponsoredChildren,
  getChildSponsors, createChild, updateChild,
  updateChildImage, assignSponsor, deleteChild
} = require('../models/childModel')

const redis = require('../config/redis')

const CACHE_KEY       = 'children:all'
const CACHE_KEY_AVAIL = 'children:available'
const CACHE_TTL       = 60 * 5

const invalidateChildrenCache = async (id = null) => {
  const keys = [CACHE_KEY, CACHE_KEY_AVAIL]
  if (id) keys.push(`children:${id}`)
  await Promise.all(keys.map(k => redis.del(k)))
}

const getChildren = async (request, reply) => {
  try {
    const cached = await redis.get(CACHE_KEY)
    if (cached) {
      return reply.send({ children: JSON.parse(cached), fromCache: true })
    }
    const children = await getAllChildren()
    await redis.set(CACHE_KEY, JSON.stringify(children), 'EX', CACHE_TTL)
    return reply.send({ children })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching children', error: err.message })
  }
}

const getChild = async (request, reply) => {
  const { id } = request.params
  const cacheKey = `children:${id}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) {
      return reply.send({ child: JSON.parse(cached), fromCache: true })
    }
    const child = await getChildById(id)
    if (!child) return reply.code(404).send({ message: 'Child not found' })
    await redis.set(cacheKey, JSON.stringify(child), 'EX', CACHE_TTL)
    return reply.send({ child })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching child', error: err.message })
  }
}

const getAvailableChildren = async (request, reply) => {
  try {
    const cached = await redis.get(CACHE_KEY_AVAIL)
    if (cached) {
      return reply.send({ children: JSON.parse(cached), fromCache: true })
    }
    const children = await getUnsponsoredChildren()
    await redis.set(CACHE_KEY_AVAIL, JSON.stringify(children), 'EX', CACHE_TTL)
    return reply.send({ children })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching children', error: err.message })
  }
}

const getChildSponsorsList = async (request, reply) => {
  try {
    const sponsors = await getChildSponsors(request.params.id)
    return reply.send({ sponsors })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching sponsors', error: err.message })
  }
}

const addChild = async (request, reply) => {
  const {
    name, age, gender, location, education,
    health_status, story, image_url,
    waiting_days, funded, price
  } = request.body
  try {
    const child = await createChild(
      name, age, gender, location, education,
      health_status, story, image_url,
      waiting_days, funded, price
    )
    await invalidateChildrenCache()
    return reply.code(201).send({ message: 'Child added successfully', child })
  } catch (err) {
    return reply.code(500).send({ message: 'Error adding child', error: err.message })
  }
}

const editChild = async (request, reply) => {
  const {
    name, age, gender, location, education,
    health_status, story, image_url,
    waiting_days, funded, price
  } = request.body
  try {
    const child = await updateChild(
      request.params.id, name, age, gender, location,
      education, health_status, story, image_url,
      waiting_days, funded, price
    )
    if (!child) return reply.code(404).send({ message: 'Child not found' })
    await invalidateChildrenCache(request.params.id)
    return reply.send({ message: 'Child updated successfully', child })
  } catch (err) {
    return reply.code(500).send({ message: 'Error updating child', error: err.message })
  }
}

const uploadChildImage = async (request, reply) => {
  try {
    const data = await request.file()
    if (!data) return reply.code(400).send({ message: 'No file uploaded' })

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
    if (!allowedTypes.includes(data.mimetype)) {
      return reply.code(400).send({ message: 'Only JPG, PNG, WEBP images allowed' })
    }

    const uploadDir = path.join(__dirname, '../../uploads/children')
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

    const ext      = path.extname(data.filename) || '.jpg'
    const fileName = `child_${request.params.id}_${Date.now()}${ext}`
    const filePath = path.join(uploadDir, fileName)

    await new Promise((resolve, reject) => {
      const writeStream = fs.createWriteStream(filePath)
      data.file.pipe(writeStream)
      writeStream.on('finish', resolve)
      writeStream.on('error', reject)
    })

    const image_url = `${process.env.API_URL || 'http://localhost:5000'}/uploads/children/${fileName}`
    const child = await updateChildImage(request.params.id, image_url)
    if (!child) return reply.code(404).send({ message: 'Child not found' })

    await invalidateChildrenCache(request.params.id)
    return reply.send({ message: 'Image uploaded successfully', image_url, child })
  } catch (err) {
    return reply.code(500).send({ message: 'Error uploading image', error: err.message })
  }
}

const linkSponsor = async (request, reply) => {
  const { sponsor_id } = request.body
  try {
    const child = await assignSponsor(request.params.id, sponsor_id)
    if (!child) return reply.code(404).send({ message: 'Child not found' })
    await invalidateChildrenCache(request.params.id)
    return reply.send({ message: 'Sponsor assigned successfully', child })
  } catch (err) {
    return reply.code(500).send({ message: 'Error assigning sponsor', error: err.message })
  }
}

const removeChild = async (request, reply) => {
  try {
    await deleteChild(request.params.id)
    await invalidateChildrenCache(request.params.id)
    return reply.send({ message: 'Child removed successfully' })
  } catch (err) {
     console.error('DELETE ERROR:', err) 
    return reply.code(500).send({ message: 'Error removing child', error: err.message })
  }
}

module.exports = {
  getChildren, getChild, getAvailableChildren,
  getChildSponsorsList, addChild, editChild,
  uploadChildImage, linkSponsor, removeChild
}