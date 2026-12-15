import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import rateLimit from 'express-rate-limit'
import StaffUser from '../../models/StaffUser.js'
import { ApiError, asyncHandler } from '../../lib/errors.js'
import { signStaff } from '../../lib/tokens.js'
import { requireStaff } from '../../middleware/auth.js'
import productsRouter from './products.js'
import inventoryRouter from './inventory.js'
import ordersRouter from './orders.js'
import couponsRouter from './coupons.js'
import staffRouter from './staff.js'
import categoriesRouter from './categories.js'

const router = Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: 'Too many sign-in attempts. Try again in a few minutes.' },
})

const staffJson = staff => ({
  id: String(staff._id), name: staff.name, email: staff.email, role: staff.role, active: staff.active,
})

router.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const { email, password } = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body)
  const staff = await StaffUser.findOne({ email: email.toLowerCase() })
  const ok = staff && staff.active && (await bcrypt.compare(password, staff.passwordHash))
  if (!ok) throw new ApiError(401, 'Email or password is not right')
  res.json({ token: signStaff(staff), staff: staffJson(staff) })
}))

router.get('/me', requireStaff(), asyncHandler(async (req, res) => {
  res.json({ staff: staffJson(req.staff) })
}))

// Products, inventory and orders are open to both roles.
router.use('/products', requireStaff('admin', 'editor'), productsRouter)
router.use('/categories', requireStaff('admin', 'editor'), categoriesRouter)
router.use('/inventory', requireStaff('admin', 'editor'), inventoryRouter)
router.use('/orders', requireStaff('admin', 'editor'), ordersRouter)
// Coupons and staff management are admin only.
router.use('/coupons', requireStaff('admin'), couponsRouter)
router.use('/staff', requireStaff('admin'), staffRouter)

export default router
