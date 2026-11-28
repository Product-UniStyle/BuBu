import { Router } from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { z } from 'zod'
import rateLimit from 'express-rate-limit'
import User from '../models/User.js'
import { ApiError, asyncHandler } from '../lib/errors.js'
import { requireCustomer } from '../middleware/auth.js'
import { signCustomer } from '../lib/tokens.js'
import { sendMail } from '../lib/mailer.js'

const router = Router()

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { error: 'Too many attempts, try again in a few minutes' } })
router.use(limiter)

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Use at least 8 characters'),
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().optional().default(''),
})
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) })

export const publicUser = user => ({
  id: String(user._id),
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  addresses: user.addresses,
  wishlist: (user.wishlist ?? []).map(String),
})

router.post('/register', asyncHandler(async (req, res) => {
  const body = registerSchema.parse(req.body)
  const email = body.email.toLowerCase()
  if (await User.exists({ email })) throw new ApiError(409, 'An account with that email already exists')
  const user = await User.create({
    email,
    passwordHash: await bcrypt.hash(body.password, 10),
    firstName: body.firstName,
    lastName: body.lastName,
  })
  sendMail({ to: user.email, subject: 'Welcome to BUBU', text: `Hi ${user.firstName}, your BUBU account is ready.` })
  res.status(201).json({ token: signCustomer(user), user: publicUser(user) })
}))

router.post('/login', asyncHandler(async (req, res) => {
  const body = loginSchema.parse(req.body)
  const user = await User.findOne({ email: body.email.toLowerCase() })
  const ok = user && (await bcrypt.compare(body.password, user.passwordHash))
  if (!ok) throw new ApiError(401, 'Email or password is not right')
  res.json({ token: signCustomer(user), user: publicUser(user) })
}))

router.post('/forgot', asyncHandler(async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body)
  const user = await User.findOne({ email: email.toLowerCase() })
  if (user) {
    const token = crypto.randomBytes(32).toString('hex')
    user.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex')
    user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000)
    await user.save()
    const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/#/account?reset=${token}`
    sendMail({ to: user.email, subject: 'Reset your BUBU password', text: `Open this link within an hour: ${link}` })
  }
  // Same answer whether or not the address exists.
  res.json({ ok: true })
}))

router.post('/reset', asyncHandler(async (req, res) => {
  const { token, password } = z.object({ token: z.string().min(10), password: z.string().min(8) }).parse(req.body)
  const hash = crypto.createHash('sha256').update(token).digest('hex')
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpiresAt: { $gt: new Date() } })
  if (!user) throw new ApiError(400, 'That reset link is invalid or has expired')
  user.passwordHash = await bcrypt.hash(password, 10)
  user.resetTokenHash = null
  user.resetTokenExpiresAt = null
  await user.save()
  res.json({ token: signCustomer(user), user: publicUser(user) })
}))

router.get('/me', requireCustomer, asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) })
}))

export default router
