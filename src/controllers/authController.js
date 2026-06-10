const bcrypt = require('bcrypt')
const { findUserByEmail, createUser } = require('../models/authModel')

// Register
const register = async (request, reply) => {
  const { name, email, password, role } = request.body

  try {
    const existingUser = await findUserByEmail(email)
    if (existingUser) {
      return reply.code(400).send({ message: 'Email already exists' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const user = await createUser(name, email, hashedPassword, role)

    return reply.code(201).send({
      message: 'User created successfully',
      user
    })
  } catch (err) {
    return reply.code(500).send({ message: 'Error creating user', error: err.message })
  }
}

// Login
const login = async (request, reply) => {
  const { email, password } = request.body

  try {
    const user = await findUserByEmail(email)

    console.log('USER FOUND:', user)
    console.log('INPUT PASSWORD:', password)

    if (!user) {
      return reply.code(401).send({ message: 'Invalid email or password' })
    }

const isMatch = await bcrypt.compare(password, user.password_hash)   
 console.log('PASSWORD MATCH:', isMatch)

    if (!isMatch) {
      return reply.code(401).send({ message: 'Invalid email or password' })
    }

    const token = request.server.jwt.sign({
      id: user.id,
      email: user.email,
      role: user.role
    })

    return reply.send({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    })
  } catch (err) {
    console.log('LOGIN ERROR:', err.message)
    return reply.code(500).send({ message: 'Login error', error: err.message })
  }
}

module.exports = { register, login }