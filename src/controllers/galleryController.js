const path = require('path')
const fs = require('fs')
const {
  getAllGalleryImages,
  getGalleryImageById,
  createGalleryImage,
  deleteGalleryImage
} = require('../models/galleryModel')

const getGallery = async (request, reply) => {
  try {
    const images = await getAllGalleryImages()
    return reply.send({ images })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching gallery', error: err.message })
  }
}

const getGalleryImage = async (request, reply) => {
  try {
    const image = await getGalleryImageById(request.params.id)
    if (!image) return reply.code(404).send({ message: 'Image not found' })
    return reply.send({ image })
  } catch (err) {
    return reply.code(500).send({ message: 'Error fetching image', error: err.message })
  }
}

const addGalleryImage = async (request, reply) => {
  try {
    const data = await request.file()

    if (!data) {
      return reply.code(400).send({ message: 'No file uploaded' })
    }

    // Save file to /uploads folder
    const filename = `gallery_${Date.now()}${path.extname(data.filename)}`
    const uploadPath = path.join(__dirname, '../../uploads', filename)

    await new Promise((resolve, reject) => {
      const writeStream = fs.createWriteStream(uploadPath)
      data.file.pipe(writeStream)
      writeStream.on('finish', resolve)
      writeStream.on('error', reject)
    })

    const title = data.fields?.title?.value || ''
    const category = data.fields?.category?.value || 'General'
    const image_url = `/uploads/${filename}`

    const image = await createGalleryImage({ title, image_url, category })
    return reply.code(201).send({ message: 'Image uploaded successfully', image })
  } catch (err) {
    return reply.code(500).send({ message: 'Error uploading image', error: err.message })
  }
}

const removeGalleryImage = async (request, reply) => {
  try {
    const image = await getGalleryImageById(request.params.id)
    if (!image) return reply.code(404).send({ message: 'Image not found' })

    // Delete file from /uploads folder
    const filePath = path.join(__dirname, '../../', image.image_url)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }

    await deleteGalleryImage(request.params.id)
    return reply.send({ message: 'Image deleted successfully' })
  } catch (err) {
    return reply.code(500).send({ message: 'Error deleting image', error: err.message })
  }
}

module.exports = { getGallery, getGalleryImage, addGalleryImage, removeGalleryImage }