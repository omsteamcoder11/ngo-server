const authenticate = async (request, reply) => {
  try {
    await request.jwtVerify()
  } catch (err) {
    return reply.code(401).send({ message: 'Unauthorized - Please login' })
  }
}

module.exports = authenticate